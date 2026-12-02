import { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';
import api from '../../services/api';

export default function EntregaModal({
  abierto,
  alquiler,
  onCerrar,
  onEntregaRegistrada
}) {
  const { usuario } = useAuth();
  const alquilerId = alquiler?.id;

  const [kilometraje, setKilometraje] = useState(() => {
    const kmActual = alquiler?.vehiculo?.kilometraje_actual;
    return kmActual !== undefined && kmActual !== null && kmActual !== ''
      ? String(Number(kmActual))
      : '';
  });
  const [combustible, setCombustible] = useState('');
  const [deposito, setDeposito] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [infoVehiculo, setInfoVehiculo] = useState(() => {
    const v = alquiler?.vehiculo;
    if (!v) return '';
    const nombre = `${v.marca || ''} ${v.modelo || ''}`.trim();
    return v.placa ? `${nombre} (${v.placa})` : nombre;
  });
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [entregaRegistrada, setEntregaRegistrada] = useState(false);

  useEffect(() => {
    if (!abierto || !alquilerId) return;

    let activo = true;
    const completarDatosDesdeApi = async () => {
      setCargandoDatos(true);
      try {
        let detalle = alquiler || null;

        try {
          const respAlquiler = await api.get(`/alquileres/${alquilerId}`);
          const dataAlquiler = respAlquiler.data?.alquiler || respAlquiler.data;
          if (dataAlquiler && typeof dataAlquiler === 'object') {
            detalle = { ...detalle, ...dataAlquiler };
          }
        } catch {
          // Respaldo con /alquileres/pendientes si falla la consulta individual
        }

        if (!detalle?.vehiculo) {
          try {
            const respPendientes = await api.get('/alquileres/pendientes');
            const lista = Array.isArray(respPendientes.data?.alquileres)
              ? respPendientes.data.alquileres
              : [];
            const encontrado = lista.find((a) => String(a.id) === String(alquilerId));
            if (encontrado) {
              detalle = { ...detalle, ...encontrado };
            }
          } catch {
            // Sin respaldo disponible
          }
        }

        if (!activo || !detalle) return;

        const vehiculo = detalle.vehiculo || null;
        const kmActual = vehiculo?.kilometraje_actual;

        if (kmActual !== undefined && kmActual !== null && kmActual !== '') {
          setKilometraje((prev) => (prev === '' ? String(Number(kmActual)) : prev));
        }

        if (vehiculo?.marca || vehiculo?.modelo || vehiculo?.placa) {
          const nombre = `${vehiculo.marca || ''} ${vehiculo.modelo || ''}`.trim();
          setInfoVehiculo(vehiculo.placa ? `${nombre} (${vehiculo.placa})` : nombre);
        }
      } finally {
        if (activo) setCargandoDatos(false);
      }
    };

    completarDatosDesdeApi();

    return () => {
      activo = false;
    };
  }, [abierto, alquilerId, alquiler]);

  if (!abierto || !alquilerId) return null;

  const handleCerrar = () => {
    if (enviando) return;
    onCerrar?.();
  };

  const registrarEntrega = async (e) => {
    e.preventDefault();
    if (enviando || entregaRegistrada) return;
    setError('');

    const km = Number(kilometraje);
    const porcentaje = Number(combustible);
    const depositoNum = deposito.trim() === '' ? 0 : Number(deposito);

    if (kilometraje.trim() === '' || !Number.isInteger(km) || km < 0) {
      setError('El kilometraje inicial debe ser un entero mayor o igual a cero.');
      return;
    }

    if (
      combustible.trim() === '' ||
      !Number.isInteger(porcentaje) ||
      porcentaje < 0 ||
      porcentaje > 100
    ) {
      setError('El combustible inicial debe estar entre 0 y 100 %.');
      return;
    }

    if (deposito.trim() !== '' && (!Number.isFinite(depositoNum) || depositoNum < 0)) {
      setError('El depósito/garantía debe ser un número positivo o cero.');
      return;
    }

    setEnviando(true);

    try {
      await api.patch(`/alquileres/${alquilerId}/entrega`, {
        kilometraje_inicial: km,
        combustible_inicial: porcentaje,
        deposito_garantia: depositoNum,
        observaciones_entrega: observaciones.trim()
      });

      setEntregaRegistrada(true);
      await onEntregaRegistrada?.(alquilerId);
      onCerrar?.();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.mensaje ||
          'No se pudo registrar la entrega.'
      );
    } finally {
      setEnviando(false);
    }
  };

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
            <div>
              <h5 className="modal-title fw-bold">Registrar entrega del vehículo</h5>
              <small style={{ color: '#94a3b8' }}>
                Alquiler N° {alquilerId}
                {infoVehiculo ? ` • ${infoVehiculo}` : ''}
                {usuario?.nombre ? ` • Responsable: ${usuario.nombre}` : ''}
              </small>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={handleCerrar}
              disabled={enviando}
            />
          </div>

          <form
            onSubmit={registrarEntrega}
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
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-semibold mb-0">Datos de entrega</h6>
                {cargandoDatos && (
                  <small style={{ color: '#94a3b8' }}>Cargando datos del vehículo...</small>
                )}
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="kilometrajeInicial" className="form-label fw-semibold">
                    Kilometraje inicial (km)
                  </label>
                  <input
                    id="kilometrajeInicial"
                    type="number"
                    className="form-control"
                    min="0"
                    value={kilometraje}
                    onChange={(e) => setKilometraje(e.target.value)}
                    placeholder="Ejemplo: 25000"
                    disabled={enviando || entregaRegistrada}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="combustibleInicial" className="form-label fw-semibold">
                    Combustible inicial (%)
                  </label>
                  <input
                    id="combustibleInicial"
                    type="number"
                    className="form-control"
                    min="0"
                    max="100"
                    value={combustible}
                    onChange={(e) => setCombustible(e.target.value)}
                    placeholder="Ejemplo: 100"
                    disabled={enviando || entregaRegistrada}
                    required
                  />
                  <small style={{ color: '#94a3b8' }}>Ingresa un porcentaje entre 0 y 100.</small>
                </div>

                <div className="col-12">
                  <label htmlFor="depositoGarantia" className="form-label fw-semibold">
                    Depósito / Garantía (Bs){' '}
                    <span style={{ color: '#94a3b8', fontWeight: 400 }}>(Opcional)</span>
                  </label>
                  <input
                    id="depositoGarantia"
                    type="number"
                    className="form-control"
                    min="0"
                    step="0.01"
                    value={deposito}
                    onChange={(e) => setDeposito(e.target.value)}
                    placeholder="Ejemplo: 500.00"
                    disabled={enviando || entregaRegistrada}
                  />
                  <small style={{ color: '#94a3b8' }}>
                    Déjalo vacío si no se cobra garantía.
                  </small>
                </div>

                <div className="col-12">
                  <label htmlFor="observacionesEntrega" className="form-label fw-semibold">
                    Observaciones del estado del vehículo al entregar
                  </label>
                  <textarea
                    id="observacionesEntrega"
                    rows="3"
                    className="form-control"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Rayones leves, llantas, accesorios incluidos, limpieza..."
                    disabled={enviando || entregaRegistrada}
                  />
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
                disabled={enviando}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rc-btn-primary"
                disabled={enviando || entregaRegistrada}
              >
                {entregaRegistrada
                  ? 'Entrega registrada'
                  : enviando
                  ? 'Registrando...'
                  : 'Registrar entrega'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}