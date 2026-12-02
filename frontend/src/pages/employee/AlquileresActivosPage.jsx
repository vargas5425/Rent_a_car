import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import api from '../../services/api';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';

const POR_PAGINA = 5;

function separarFechaYHora(valor) {
  if (!valor) return { fecha: 'Sin registrar', hora: '' };
  const date = new Date(valor);
  if (Number.isNaN(date.getTime())) {
    return { fecha: 'Fecha inválida', hora: '' };
  }
  return {
    fecha: date.toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' }),
    hora: date.toLocaleTimeString('es-BO', { hour: 'numeric', minute: '2-digit', hour12: true })
  };
}

function CeldaFechaHora({ valor }) {
  const { fecha, hora } = separarFechaYHora(valor);
  return (
    <div style={{ whiteSpace: 'nowrap' }}>
      <div>{fecha}</div>
      {hora && <small style={{ color: '#7f95a5' }}>{hora}</small>}
    </div>
  );
}

export default function AlquileresActivosPage() {
  const navigate = useNavigate();
  const [alquileres, setAlquileres] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let activo = true;
    const cargarAlquileres = async () => {
      setCargando(true);
      setError('');
      try {
        const respuesta = await api.get('/alquileres/activos');
        if (!activo) return;
        setAlquileres(respuesta.data.alquileres || []);
      } catch (err) {
        if (!activo) return;
        setAlquileres([]);
        setError(
          err.response?.data?.error ||
            err.response?.data?.mensaje ||
            'No se pudieron cargar los alquileres activos.'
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
      titulo="Alquileres activos"
      subtitulo={`Total activos: ${alquileres.length}`}
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar cliente o vehículo..."
      acciones={acciones}
    >
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Entrega</th>
                <th>Fin estimado</th>
                <th>Monto</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando alquileres...
                  </td>
                </tr>
              ) : paginadas.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>
                    No hay alquileres activos actualmente.
                  </td>
                </tr>
              ) : (
                paginadas.map((alquiler) => (
                  <tr key={alquiler.id}>
                    <td>
                      <strong>#{alquiler.id}</strong>
                    </td>
                    <td>{alquiler.usuario?.nombre || `Cliente #${alquiler.usuario_id}`}</td>
                    <td>
                      {alquiler.vehiculo ? (
                        <>
                          <div className="rc-link-accent">
                            {alquiler.vehiculo.marca} {alquiler.vehiculo.modelo}
                          </div>
                          {alquiler.vehiculo.placa && (
                            <small style={{ color: '#7f95a5' }}>{alquiler.vehiculo.placa}</small>
                          )}
                        </>
                      ) : (
                        `Vehículo #${alquiler.vehiculo_id}`
                      )}
                    </td>
                    <td>
                      <CeldaFechaHora valor={alquiler.fecha_entrega} />
                    </td>
                    <td>
                      <CeldaFechaHora valor={alquiler.fecha_fin} />
                    </td>
                    <td>
                      <strong>Bs {Number(alquiler.monto_total).toFixed(2)}</strong>
                    </td>
                    <td>{alquiler.estado}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div className="d-inline-flex gap-2">
                        <button
                          type="button"
                          className="rc-btn-outline"
                          onClick={() =>
                            navigate(`/dashboard/alquileres/${alquiler.id}/devolucion`)
                          }
                        >
                          Devolución
                        </button>
                        <button
                          type="button"
                          className="rc-btn-primary"
                          onClick={() => navigate(`/dashboard/alquileres/${alquiler.id}/pagos`)}
                        >
                          Pago
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
    </AdminPanelLayout>
  );
}