import { useState, useEffect } from 'react';
import api from '../../services/api';
import { obtenerUrlImagen } from '../../utils/imagenes';

const FORM_INICIAL = {
  placa: '',
  marca: '',
  modelo: '',
  anio: 2024,
  categoria_id: '',
  transmision: 'MANUAL',
  pasajeros: 5,
  kilometraje_actual: 0,
  estado: 'DISPONIBLE',
  imagen_url: ''
};

function construirEstadoInicial(vehiculo, categorias) {
  if (vehiculo) {
    return {
      placa: vehiculo.placa || '',
      marca: vehiculo.marca || '',
      modelo: vehiculo.modelo || '',
      anio: vehiculo.anio ?? 2024,
      categoria_id: vehiculo.categoria_id
        ? String(vehiculo.categoria_id)
        : vehiculo.categoria?.id
        ? String(vehiculo.categoria.id)
        : '',
      transmision: vehiculo.transmision || 'MANUAL',
      pasajeros: vehiculo.pasajeros ?? 5,
      kilometraje_actual: vehiculo.kilometraje_actual ?? 0,
      estado: vehiculo.estado || 'DISPONIBLE',
      imagen_url: vehiculo.imagen_url || ''
    };
  }

  return {
    ...FORM_INICIAL,
    categoria_id: categorias[0]?.id ? String(categorias[0].id) : ''
  };
}

export default function VehiculoModal({
  abierto,
  vehiculo,
  categorias = [],
  onCerrar,
  onGuardado
}) {
  const esEdicion = Boolean(vehiculo?.id);

  const [formData, setFormData] = useState(() => construirEstadoInicial(vehiculo, categorias));
  const [previewLocal, setPreviewLocal] = useState('');
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState('');

  const limpiarPreviewLocal = () => {
    if (previewLocal) {
      URL.revokeObjectURL(previewLocal);
      setPreviewLocal('');
    }
  };

  useEffect(() => {
    return () => {
      if (previewLocal) URL.revokeObjectURL(previewLocal);
    };
  }, [previewLocal]);

  if (!abierto) return null;

  const handleCerrar = () => {
    if (guardando || subiendoImagen) return;
    limpiarPreviewLocal();
    setErrorModal('');
    onCerrar?.();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    limpiarPreviewLocal();
    const localUrl = URL.createObjectURL(file);
    setPreviewLocal(localUrl);
    setErrorModal('');
    setSubiendoImagen(true);

    const uploadData = new FormData();
    uploadData.append('imagen', file);

    try {
      const res = await api.post('/vehiculos/upload', uploadData);
      if (res.data?.imagen_url) {
        setFormData((prev) => ({ ...prev, imagen_url: res.data.imagen_url }));
      }
    } catch (err) {
      limpiarPreviewLocal();
      const msg = err.response?.data?.error || 'Error al subir la imagen';
      setErrorModal(msg);
    } finally {
      setSubiendoImagen(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorModal('');
    setGuardando(true);

    const payload = {
      placa: formData.placa.trim(),
      marca: formData.marca.trim(),
      modelo: formData.modelo.trim(),
      anio: Number(formData.anio),
      categoria_id: formData.categoria_id ? Number(formData.categoria_id) : null,
      transmision: formData.transmision,
      pasajeros: Number(formData.pasajeros),
      kilometraje_actual: Number(formData.kilometraje_actual),
      estado: formData.estado,
      imagen_url: formData.imagen_url
    };

    try {
      if (esEdicion) {
        await api.put(`/vehiculos/${vehiculo.id}`, payload);
      } else {
        await api.post('/vehiculos', payload);
      }

      limpiarPreviewLocal();
      await onGuardado?.(
        esEdicion ? '¡Vehículo actualizado exitosamente!' : '¡Vehículo creado exitosamente!'
      );
      onCerrar?.();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        `Error al ${esEdicion ? 'actualizar' : 'crear'} vehículo`;
      setErrorModal(msg);
    } finally {
      setGuardando(false);
    }
  };

  const imagenPreview = previewLocal || formData.imagen_url;

  return (
    <div
      className="modal d-block"
      tabIndex={-1}
      style={{
        backgroundColor: 'rgba(0,0,0,0.7)',
        zIndex: 1050,
        overflowY: 'auto'
      }}
      onClick={handleCerrar}
    >
      <div
        className="modal-dialog modal-lg modal-dialog-centered"
        style={{ margin: '24px auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modal-content"
          style={{
            backgroundColor: '#0f222e',
            color: '#f1f5f9',
            border: '1px solid rgba(148,163,184,0.2)',
            maxHeight: '88vh',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            className="modal-header"
            style={{ borderBottomColor: 'rgba(148,163,184,0.15)', flexShrink: 0 }}
          >
            <h5 className="modal-title fw-bold">
              {esEdicion ? 'Editar Vehículo' : 'Registrar Nuevo Vehículo'}
            </h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={handleCerrar}
              disabled={guardando || subiendoImagen}
            />
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flex: '1 1 auto'
            }}
          >
            <div
              className="modal-body"
              style={{ overflowY: 'auto', flex: '1 1 auto' }}
            >
              {errorModal && <div className="alert alert-danger">{errorModal}</div>}

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Placa / Código</label>
                  <input
                    type="text"
                    name="placa"
                    className="form-control"
                    value={formData.placa}
                    onChange={handleChange}
                    required
                    disabled={guardando}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Año</label>
                  <input
                    type="number"
                    name="anio"
                    className="form-control"
                    value={formData.anio}
                    onChange={handleChange}
                    required
                    disabled={guardando}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Marca</label>
                  <input
                    type="text"
                    name="marca"
                    className="form-control"
                    value={formData.marca}
                    onChange={handleChange}
                    required
                    disabled={guardando}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Modelo</label>
                  <input
                    type="text"
                    name="modelo"
                    className="form-control"
                    value={formData.modelo}
                    onChange={handleChange}
                    required
                    disabled={guardando}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Categoría</label>
                  <select
                    name="categoria_id"
                    className="form-select"
                    value={formData.categoria_id}
                    onChange={handleChange}
                    required
                    disabled={guardando}
                  >
                    <option value="">Seleccione una categoría</option>
                    {categorias.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Transmisión</label>
                  <select
                    name="transmision"
                    className="form-select"
                    value={formData.transmision}
                    onChange={handleChange}
                    disabled={guardando}
                  >
                    <option value="MANUAL">MANUAL</option>
                    <option value="AUTOMATICA">AUTOMÁTICA</option>
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Pasajeros</label>
                  <input
                    type="number"
                    name="pasajeros"
                    className="form-control"
                    value={formData.pasajeros}
                    onChange={handleChange}
                    min="1"
                    required
                    disabled={guardando}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label">Kilometraje</label>
                  <input
                    type="number"
                    name="kilometraje_actual"
                    className="form-control"
                    value={formData.kilometraje_actual}
                    onChange={handleChange}
                    min="0"
                    required
                    disabled={guardando}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label">Estado</label>
                  <select
                    name="estado"
                    className="form-select"
                    value={formData.estado}
                    onChange={handleChange}
                    disabled={guardando}
                  >
                    <option value="DISPONIBLE">DISPONIBLE</option>
                    <option value="MANTENIMIENTO">MANTENIMIENTO</option>
                    <option value="ALQUILADA">ALQUILADA</option>
                    <option value="RESERVADA">RESERVADA</option>
                  </select>
                </div>

                <div className="col-12">
                  <label className="form-label">Imagen del Vehículo</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-control"
                    onChange={handleImageUpload}
                    disabled={subiendoImagen || guardando}
                  />
                  {subiendoImagen && (
                    <small className="text-info d-block mt-1">Subiendo imagen...</small>
                  )}

                  {imagenPreview && (
                    <div className="mt-3">
                      <img
                        src={obtenerUrlImagen(imagenPreview)}
                        alt="Vista previa"
                        className="rounded border"
                        style={{
                          width: '100%',
                          maxWidth: '320px',
                          height: '190px',
                          objectFit: 'cover',
                          borderColor: 'rgba(148,163,184,0.2)'
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div
              className="modal-footer"
              style={{ borderTopColor: 'rgba(148,163,184,0.15)', flexShrink: 0 }}
            >
              <button
                type="button"
                className="rc-btn-outline"
                onClick={handleCerrar}
                disabled={guardando || subiendoImagen}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rc-btn-primary"
                disabled={guardando || subiendoImagen}
              >
                {guardando
                  ? 'Guardando...'
                  : esEdicion
                  ? 'Guardar Cambios'
                  : 'Registrar Vehículo'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}