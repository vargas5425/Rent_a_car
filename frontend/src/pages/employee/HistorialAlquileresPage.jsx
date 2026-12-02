import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import api from '../../services/api';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';
import DetalleAlquilerModal from '../../components/modals/DetalleAlquilerModal';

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

export default function HistorialAlquileresPage() {
  const navigate = useNavigate();
  const [alquileres, setAlquileres] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [alquilerSeleccionado, setAlquilerSeleccionado] = useState(null);
  const [hoverKey, setHoverKey] = useState(null);

  useEffect(() => {
    let activo = true;
    const cargarHistorial = async () => {
      try {
        setCargando(true);
        setError('');
        const respuesta = await api.get('/alquileres/historial');
        if (!activo) return;
        setAlquileres(respuesta.data.alquileres || []);
      } catch (err) {
        if (!activo) return;
        setError(err.response?.data?.mensaje || 'No se pudo cargar el historial.');
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargarHistorial();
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

  const formatearMonto = (monto) => `Bs ${Number(monto ?? 0).toFixed(2)}`;

  const acciones = (
    <button
      type="button"
      className="rc-btn-primary"
      onClick={() => setRecarga((n) => n + 1)}
      disabled={cargando}
    >
      <RefreshCw size={14} />
      <span>{cargando ? 'Actualizando...' : 'Actualizar'}</span>
    </button>
  );

  return (
    <AdminPanelLayout
      titulo="Historial de alquileres"
      subtitulo="Consulta los alquileres finalizados, cargos adicionales y estado de pagos."
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar cliente, vehículo o placa..."
      acciones={acciones}
    >
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>Alquiler / Reserva</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Devolución</th>
                <th>Total final</th>
                <th>Total pagado</th>
                <th>Garantía</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando historial...
                  </td>
                </tr>
              ) : paginadas.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>
                    No existen alquileres finalizados.
                  </td>
                </tr>
              ) : (
                paginadas.map((alquiler) => {
                  const saldo = Number(alquiler.saldo_pendiente ?? 0);
                  const garantia = Number(alquiler.deposito_garantia ?? 0);
                  const detallesHover = hoverKey === `${alquiler.id}-detalles`;
                  const pagosHover = hoverKey === `${alquiler.id}-pagos`;

                  return (
                    <tr key={alquiler.id}>
                      <td>
                        <strong>A-{alquiler.id}</strong>
                        <div>
                          <small style={{ color: '#7f95a5' }}>R-{alquiler.reserva_id || 'N/A'}</small>
                        </div>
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
                        <CeldaFechaHora valor={alquiler.fecha_devolucion} />
                      </td>
                      <td>
                        <strong>{formatearMonto(alquiler.total_final)}</strong>
                      </td>
                      <td>{formatearMonto(alquiler.total_pagado)}</td>
                      <td>
                        <strong>{formatearMonto(garantia)}</strong>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="rc-btn-outline"
                            onMouseEnter={() => setHoverKey(`${alquiler.id}-detalles`)}
                            onMouseLeave={() => setHoverKey(null)}
                            onClick={() => setAlquilerSeleccionado(alquiler)}
                            style={
                              detallesHover
                                ? {
                                    backgroundColor: '#152d3c',
                                    borderColor: '#38bdf8',
                                    color: '#ffffff',
                                    boxShadow: '0 0 10px rgba(56, 189, 248, 0.35)'
                                  }
                                : undefined
                            }
                          >
                            Detalles
                          </button>

                          {saldo > 0 && (
                            <button
                              type="button"
                              className="rc-btn-primary"
                              onMouseEnter={() => setHoverKey(`${alquiler.id}-pagos`)}
                              onMouseLeave={() => setHoverKey(null)}
                              onClick={() => navigate(`/dashboard/alquileres/${alquiler.id}/pagos`)}
                              style={
                                pagosHover
                                  ? {
                                      backgroundColor: '#10b981',
                                      borderColor: '#10b981',
                                      color: '#062118',
                                      boxShadow: '0 0 12px rgba(16, 185, 129, 0.45)'
                                    }
                                  : undefined
                              }
                            >
                              Pagos
                            </button>
                          )}
                        </div>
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

      <DetalleAlquilerModal
        alquiler={alquilerSeleccionado}
        onCerrar={() => setAlquilerSeleccionado(null)}
      />
    </AdminPanelLayout>
  );
}