import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  listarTodasLasReservas,
  confirmarReserva,
  cancelarReserva,
  crearAlquilerDesdeReserva
} from '../../services/reservasService';
import {
  ESTADOS_RESERVA,
  ETIQUETA_ESTADO,
  formatearBs,
  puedeCancelar
} from '../../utils/reservas';
import EstadoBadge from '../../components/reservas/EstadoBadge';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';

const POR_PAGINA = 5;

function separarFechaYHora(valor) {
  if (!valor) return { fecha: '—', hora: '' };
  const date = new Date(valor);
  if (Number.isNaN(date.getTime())) {
    return { fecha: String(valor), hora: '' };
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

const estiloDeshabilitado = {
  opacity: 0.35,
  cursor: 'not-allowed',
  backgroundColor: 'transparent',
  borderColor: 'rgba(148, 163, 184, 0.14)',
  color: '#7f95a5',
  boxShadow: 'none'
};

export default function GestionReservasPage() {
  const [reservas, setReservas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('TODAS');
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [accionEnCurso, setAccionEnCurso] = useState(null);
  const [hoverKey, setHoverKey] = useState(null);
  const [alquilerCreadoIds, setAlquilerCreadoIds] = useState(() => new Set());

  useEffect(() => {
    const socket = io('http://localhost:4000');
    const refrescar = () => setRecarga((n) => n + 1);
    socket.on('reserva-creada', refrescar);
    socket.on('reserva-actualizada', refrescar);
    socket.on('alquiler-creado', refrescar);
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    let isMounted = true;
    const cargar = async () => {
      setCargando(true);
      setError('');
      try {
        const datos = await listarTodasLasReservas();
        if (isMounted) setReservas(datos);
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.error ||
              err.response?.data?.mensaje ||
              'No se pudieron cargar las reservas.'
          );
        }
      } finally {
        if (isMounted) setCargando(false);
      }
    };
    cargar();
    return () => {
      isMounted = false;
    };
  }, [recarga]);

  const ejecutar = async (accion, id, mensajeError) => {
    if (accionEnCurso !== null) return;
    setAccionEnCurso(id);
    setError('');
    try {
      await accion(id);
      setRecarga((n) => n + 1);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.mensaje || mensajeError);
    } finally {
      setAccionEnCurso(null);
    }
  };

  const handleCrearAlquiler = async (reservaId) => {
    if (accionEnCurso !== null) return;
    if (!window.confirm(`¿Deseas crear un alquiler para la reserva R-${reservaId}?`)) return;
    setAccionEnCurso(reservaId);
    try {
      setError('');
      const alquiler = await crearAlquilerDesdeReserva(reservaId);
      setAlquilerCreadoIds((prev) => {
        const siguiente = new Set(prev);
        siguiente.add(reservaId);
        return siguiente;
      });
      window.alert(`Alquiler #${alquiler.id} creado correctamente. Ya está pendiente de entrega.`);
      setRecarga((n) => n + 1);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.mensaje ||
          'No se pudo crear el alquiler.'
      );
    } finally {
      setAccionEnCurso(null);
    }
  };

  const handleCancelar = (id) => {
    if (window.confirm('¿Seguro que deseas cancelar esta reserva?')) {
      ejecutar(cancelarReserva, id, 'No se pudo cancelar la reserva.');
    }
  };

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return reservas.filter((r) => {
      const pasaEstado = filtro === 'TODAS' || r.estado === filtro;
      if (!pasaEstado) return false;
      if (!q) return true;
      return (
        String(r.id).includes(q) ||
        String(r.usuario?.nombre || '').toLowerCase().includes(q) ||
        String(r.vehiculo?.marca || '').toLowerCase().includes(q) ||
        String(r.vehiculo?.modelo || '').toLowerCase().includes(q) ||
        String(r.vehiculo?.placa || '').toLowerCase().includes(q)
      );
    });
  }, [reservas, filtro, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const paginadas = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return visibles.slice(inicio, inicio + POR_PAGINA);
  }, [visibles, paginaSegura]);

  const acciones = (
    <select
      className="rc-btn-outline"
      style={{ backgroundColor: '#0f222e' }}
      value={filtro}
      onChange={(e) => {
        setFiltro(e.target.value);
        setPaginaActual(1);
      }}
    >
      <option value="TODAS">Todos los estados</option>
      {[...ESTADOS_RESERVA, 'CANCELADA'].map((estado) => (
        <option key={estado} value={estado}>
          {ETIQUETA_ESTADO[estado]}
        </option>
      ))}
    </select>
  );

  return (
    <AdminPanelLayout
      titulo="Gestión de Reservas"
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar por cliente, vehículo o placa..."
      notificacionesCount={reservas.filter((r) => r.estado === 'RESERVADA').length}
      acciones={acciones}
    >
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Entrega</th>
                <th>Devolución</th>
                <th>Total</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando reservas...
                  </td>
                </tr>
              ) : paginadas.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>
                    No hay reservas para mostrar.
                  </td>
                </tr>
              ) : (
                paginadas.map((r) => {
                  const esReservada = r.estado === 'RESERVADA';
                  const esConfirmada = r.estado === 'CONFIRMADA';
                  const tieneAlquiler =
                    alquilerCreadoIds.has(r.id) ||
                    Boolean(r.alquiler || r.alquiler_id || r.alquilerId);
                  const yaEntregadoOFinalizado = ['ALQUILADA', 'FINALIZADA', 'CANCELADA'].includes(
                    r.estado
                  );

                  const confirmarHabilitado = esReservada && accionEnCurso === null;
                  const crearAlquilerHabilitado =
                    esConfirmada && !tieneAlquiler && accionEnCurso === null;
                  const cancelarHabilitado =
                    (esReservada || esConfirmada) &&
                    !yaEntregadoOFinalizado &&
                    puedeCancelar(r.estado) &&
                    accionEnCurso === null;

                  const verHover = hoverKey === `${r.id}-ver`;
                  const segHover =
                    (confirmarHabilitado || crearAlquilerHabilitado) &&
                    hoverKey === `${r.id}-seg`;
                  const canHover = cancelarHabilitado && hoverKey === `${r.id}-can`;

                  return (
                    <tr key={r.id}>
                      <td>
                        <strong>R-{r.id}</strong>
                      </td>
                      <td>{r.usuario ? r.usuario.nombre : '—'}</td>
                      <td>
                        {r.vehiculo ? (
                          <>
                            <div className="rc-link-accent">
                              {r.vehiculo.marca} {r.vehiculo.modelo}
                            </div>
                            {r.vehiculo.placa && (
                              <small style={{ color: '#7f95a5' }}>{r.vehiculo.placa}</small>
                            )}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <CeldaFechaHora valor={r.fecha_inicio} />
                      </td>
                      <td>
                        <CeldaFechaHora valor={r.fecha_fin} />
                      </td>
                      <td>
                        <strong>{formatearBs(r.total)}</strong>
                      </td>
                      <td>
                        <EstadoBadge estado={r.estado} />
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div className="d-inline-flex gap-2">
                          <Link
                            to={`/reservas/${r.id}`}
                            className="rc-btn-outline"
                            onMouseEnter={() => setHoverKey(`${r.id}-ver`)}
                            onMouseLeave={() => setHoverKey(null)}
                            style={
                              verHover
                                ? {
                                    backgroundColor: '#152d3c',
                                    borderColor: '#38bdf8',
                                    color: '#ffffff',
                                    boxShadow: '0 0 10px rgba(56, 189, 248, 0.35)'
                                  }
                                : undefined
                            }
                          >
                            Ver
                          </Link>

                          {esConfirmada ? (
                            <button
                              type="button"
                              className="rc-btn-primary"
                              disabled={!crearAlquilerHabilitado}
                              onMouseEnter={() => {
                                if (crearAlquilerHabilitado) {
                                  setHoverKey(`${r.id}-seg`);
                                }
                              }}
                              onMouseLeave={() => setHoverKey(null)}
                              onClick={() => handleCrearAlquiler(r.id)}
                              style={
                                !crearAlquilerHabilitado
                                  ? estiloDeshabilitado
                                  : segHover
                                  ? {
                                      backgroundColor: '#10b981',
                                      borderColor: '#10b981',
                                      color: '#062118',
                                      boxShadow: '0 0 12px rgba(16, 185, 129, 0.45)'
                                    }
                                  : undefined
                              }
                            >
                              {accionEnCurso === r.id ? 'Espere...' : 'Alquiler'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="rc-btn-primary"
                              disabled={!confirmarHabilitado}
                              onMouseEnter={() => {
                                if (confirmarHabilitado) {
                                  setHoverKey(`${r.id}-seg`);
                                }
                              }}
                              onMouseLeave={() => setHoverKey(null)}
                              onClick={() =>
                                ejecutar(confirmarReserva, r.id, 'No se pudo confirmar la reserva.')
                              }
                              style={
                                !confirmarHabilitado
                                  ? estiloDeshabilitado
                                  : segHover
                                  ? {
                                      backgroundColor: '#10b981',
                                      borderColor: '#10b981',
                                      color: '#062118',
                                      boxShadow: '0 0 12px rgba(16, 185, 129, 0.45)'
                                    }
                                  : undefined
                              }
                            >
                              {accionEnCurso === r.id && esReservada ? 'Espere...' : 'Confirmar'}
                            </button>
                          )}

                          <button
                            type="button"
                            className="rc-btn-outline"
                            disabled={!cancelarHabilitado}
                            onMouseEnter={() => {
                              if (cancelarHabilitado) {
                                setHoverKey(`${r.id}-can`);
                              }
                            }}
                            onMouseLeave={() => setHoverKey(null)}
                            onClick={() => handleCancelar(r.id)}
                            style={
                              !cancelarHabilitado
                                ? estiloDeshabilitado
                                : canHover
                                ? {
                                    backgroundColor: 'rgba(239, 68, 68, 0.16)',
                                    borderColor: '#f87171',
                                    color: '#fca5a5',
                                    boxShadow: '0 0 12px rgba(248, 113, 113, 0.35)'
                                  }
                                : undefined
                            }
                          >
                            {accionEnCurso === r.id && cancelarHabilitado ? 'Espere...' : 'Cancelar'}
                          </button>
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

      {visibles.length > POR_PAGINA && (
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