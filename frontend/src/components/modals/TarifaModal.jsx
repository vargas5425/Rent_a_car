import { useState } from 'react';
import { tarifaService } from '../../services/tarifaService';

const FORM_INICIAL = {
  modalidad: 'DIA',
  precio: '',
  tipo: 'categoria',
  categoria_id: '',
  vehiculo_id: ''
};

export default function TarifaModal({
  abierto,
  categorias = [],
  vehiculos = [],
  onCerrar,
  onGuardado
}) {
  const [formData, setFormData] = useState(FORM_INICIAL);
  const [errorModal, setErrorModal] = useState('');
  const [guardando, setGuardando] = useState(false);

  if (!abierto) return null;

  const handleCerrar = () => {
    if (guardando) return;
    setErrorModal('');
    setFormData(FORM_INICIAL);
    onCerrar?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorModal('');
    setGuardando(true);

    try {
      const payload = {
        modalidad: formData.modalidad,
        precio: parseFloat(formData.precio),
        categoria_id: formData.tipo === 'categoria' ? parseInt(formData.categoria_id, 10) : null,
        vehiculo_id: formData.tipo === 'vehiculo' ? parseInt(formData.vehiculo_id, 10) : null
      };

      await tarifaService.crear(payload);
      setFormData(FORM_INICIAL);
      await onGuardado?.('¡Tarifa creada con éxito!');
      onCerrar?.();
    } catch (error) {
      setErrorModal(
        error.response?.data?.error || error.message || 'No se pudo crear la tarifa.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="modal d-block"
      tabIndex={-1}
      style={{
        backgroundColor: 'rgba(0,0,0,0.65)',
        zIndex: 1050
      }}
      onClick={handleCerrar}
    >
      <div
        className="modal-dialog modal-lg modal-dialog-centered"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modal-content"
          style={{
            backgroundColor: '#0f222e',
            color: '#f1f5f9',
            border: '1px solid rgba(148,163,184,0.2)'
          }}
        >
          <div
            className="modal-header"
            style={{ borderBottomColor: 'rgba(148,163,184,0.15)' }}
          >
            <h5 className="modal-title fw-bold">Agregar Nueva Tarifa</h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={handleCerrar}
              disabled={guardando}
            />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {errorModal && <div className="alert alert-danger">{errorModal}</div>}

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Aplicar tarifa a:</label>
                  <select
                    className="form-select"
                    value={formData.tipo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tipo: e.target.value,
                        categoria_id: '',
                        vehiculo_id: ''
                      })
                    }
                    disabled={guardando}
                  >
                    <option value="categoria">Toda una Categoría</option>
                    <option value="vehiculo">Un Vehículo Específico</option>
                  </select>
                </div>

                <div className="col-md-6">
                  {formData.tipo === 'categoria' ? (
                    <>
                      <label className="form-label">Categoría</label>
                      <select
                        className="form-select"
                        value={formData.categoria_id}
                        onChange={(e) =>
                          setFormData({ ...formData, categoria_id: e.target.value })
                        }
                        required
                        disabled={guardando}
                      >
                        <option value="">Seleccione categoría</option>
                        {categorias.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.nombre}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <label className="form-label">Vehículo</label>
                      <select
                        className="form-select"
                        value={formData.vehiculo_id}
                        onChange={(e) =>
                          setFormData({ ...formData, vehiculo_id: e.target.value })
                        }
                        required
                        disabled={guardando}
                      >
                        <option value="">Seleccione vehículo</option>
                        {vehiculos.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.marca} {v.modelo} ({v.placa})
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="form-label">Modalidad</label>
                  <select
                    className="form-select"
                    value={formData.modalidad}
                    onChange={(e) =>
                      setFormData({ ...formData, modalidad: e.target.value })
                    }
                    disabled={guardando}
                  >
                    <option value="HORA">Por Hora</option>
                    <option value="DIA">Por Día</option>
                    <option value="SEMANA">Por Semana</option>
                    <option value="MES">Por Mes</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Precio (Bs)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.precio}
                    onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                    required
                    min="1"
                    step="0.01"
                    disabled={guardando}
                  />
                </div>
              </div>
            </div>

            <div
              className="modal-footer"
              style={{ borderTopColor: 'rgba(148,163,184,0.15)' }}
            >
              <button
                type="button"
                className="rc-btn-outline"
                onClick={handleCerrar}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button type="submit" className="rc-btn-primary" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar Tarifa'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}