import { useEffect, useState, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import api from '../../services/api';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';
import EntregaModal from '../../components/modals/EntregaModal';

const POR_PAGINA = 5;

function yaTieneEntregaRegistrada(alquiler, entregadosEnSesion) {
  if (!alquiler) return false;
  const alquilerIdStr = String(alquiler.id);
  if (entregadosEnSesion.has(alquilerIdStr)) return true;
  if (alquiler.fecha_entrega || alquiler.fechaEntrega || alquiler.entrega || alquiler.entregado) {
    return true;
  }
  const estado = String(alquiler.estado || '').toUpperCase();
  return estado === 'ENTREGADO' || estado === 'EN_CURSO' || estado === 'ACTIVO';
}

export default function AlquileresPendientesPage() {
  const [alquileres, setAlquileres] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [entregadosEnSesion, setEntregadosEnSesion] = useState(() => new Set());

  const [modalAbierto, setModalAbierto] = useState(false);
  const [alquilerSeleccionado, setAlquilerSeleccionado] = useState(null);

  useEffect(() => {
    let activo = true;
    const cargarAlquileres = async () => {
      setCargando(true);
      setError('');
      try {
        const respuesta = await api.get('/alquileres/pendientes');
        if (!activo) return;
        setAlquileres(respuesta.data.alquileres || []);
      } catch (err) {
        if (!activo) return;
        setAlquileres([]);
        setError(
          err.response?.data?.error ||
            err.response?.data?.mensaje ||
            'No se pudieron cargar los alquileres pendientes.'
        );
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargarAlquileres();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return alquileres;
    return alquileres.filter(
      (a) =>
        String(a.id).includes(q) ||
        String(a.usuario?.nombre || '').toLowerCase().includes(q) ||
        String(a.vehiculo?.marca || '').toLowerCase().includes(q) ||
        String(a.vehiculo?.modelo || '').toLowerCase().includes(q) ||
        String(a.vehiculo?.placa || '').toLowerCase().includes(q)
    );
  }, [alquileres, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const paginadas = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return filtrados.slice(inicio, inicio + POR_PAGINA);
  }, [filtrados, paginaSegura]);

  const formatearFecha = (fecha) => {
    if (!fecha) return 'Sin registrar';
    const valor = new Date(fecha);
    return Number.isNaN(valor.getTime()) ? 'Fecha inválida' : valor.toLocaleString('es-BO');
  };

  const abrirModalEntrega = (alquiler) => {
    setAlquilerSeleccionado(alquiler);
    setModalAbierto(true);
  };

  const cerrarModalEntrega = () => {
    setModalAbierto(false);
    setAlquilerSeleccionado(null);
  };

  const handleEntregaRegistrada = (alquilerId) => {
    setEntregadosEnSesion((prev) => {
      const siguiente = new Set(prev);
      siguiente.add(String(alquilerId));
      return siguiente;
    });
    setMensaje(`Entrega del alquiler #${alquilerId} registrada correctamente.`);
    setTimeout(() => setMensaje(''), 3000);
    setRecarga((n) => n + 1);
  };

  const acciones = (
    <button
      type="button"
      className="rc-btn-primary"
      onClick={() => setRecarga((n) => n + 1)}
      disabled={cargando}
    >
      <RefreshCw size={14} />
      <span>{cargando ? 'Actualizando...' : 'Actualizar lista'}</span>
    </button>
  );

  return (
    <AdminPanelLayout
      titulo="Alquileres pendientes"
      subtitulo={`Total pendientes: ${alquileres.length}`}
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar cliente o vehículo..."
      notificacionesCount={alquileres.length}
      acciones={acciones}
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>Alquiler / Reserva</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Inicio / Fin</th>
                <th>Modalidad</th>
                <th>Monto</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando alquileres pendientes...
                  </td>
                </tr>
              ) : paginadas.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px' }}>
                    No hay alquileres pendientes de entrega.
                  </td>
                </tr>
              ) : (
                paginadas.map((alquiler) => {
                  const entregaRegistrada = yaTieneEntregaRegistrada(
                    alquiler,
                    entregadosEnSesion
                  );

                  return (
                    <tr key={alquiler.id}>
                      <td>
                        <strong>A-{alquiler.id}</strong>
                        <div>
                          <small style={{ color: '#7f95a5' }}>
                            Reserva: R-{alquiler.reserva_id || '-'}
                          </small>
                        </div>
                      </td>
                      <td>{alquiler.usuario?.nombre || `Cliente #${alquiler.usuario_id}`}</td>
                      <td>
                        {alquiler.vehiculo ? (
                          <>
                            <div className="rc-link-accent">
                              {alquiler.vehiculo.marca} {alquiler.vehiculo.modelo}
                            </div>
                            <small style={{ color: '#7f95a5' }}>{alquiler.vehiculo.placa}</small>
                          </>
                        ) : (
                          `Vehículo #${alquiler.vehiculo_id}`
                        )}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div>Del: {formatearFecha(alquiler.fecha_inicio)}</div>
                        <small style={{ color: '#7f95a5' }}>
                          Al: {formatearFecha(alquiler.fecha_fin)}
                        </small>
                      </td>
                      <td>{alquiler.modalidad || 'N/A'}</td>
                      <td>
                        <strong>Bs {Number(alquiler.monto_total).toFixed(2)}</strong>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="rc-btn-primary"
                          disabled={entregaRegistrada}
                          onClick={() => abrirModalEntrega(alquiler)}
                        >
                          {entregaRegistrada ? 'Entrega registrada' : 'Registrar entrega'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filtrados.length > POR_PAGINA && (
        <div className="rc-panel-pagination">
          <button
            type="button"
            className="rc-page-btn"
            disabled={paginaSegura === 1}
            onClick={() => setPaginaActual(paginaSegura - 1)}
          >
            Anterior
          </button>

          {Array.from({ length: totalPaginas }, (_, idx) => idx + 1).map((num) => (
            <button
              key={num}
              type="button"
              className={`rc-page-btn ${paginaSegura === num ? 'active' : ''}`}
              onClick={() => setPaginaActual(num)}
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            className="rc-page-btn"
            disabled={paginaSegura === totalPaginas}
            onClick={() => setPaginaActual(paginaSegura + 1)}
          >
            Siguiente
          </button>
        </div>
      )}

      <EntregaModal
        key={modalAbierto ? (alquilerSeleccionado?.id ?? 'nuevo') : 'cerrado'}
        abierto={modalAbierto}
        alquiler={alquilerSeleccionado}
        onCerrar={cerrarModalEntrega}
        onEntregaRegistrada={handleEntregaRegistrada}
      />
    </AdminPanelLayout>
  );
}