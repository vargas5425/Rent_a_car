import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  Car,
  KeyRound,
  CalendarCheck,
  TrendingUp,
  Award,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import api from '../../services/api';
import { listarTodasLasReservas } from '../../services/reservasService';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';

function formatearBs(valor) {
  return `Bs ${Number(valor || 0).toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function esMismoMes(fechaStr, referencia) {
  if (!fechaStr) return false;
  const d = new Date(fechaStr);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === referencia.getFullYear() &&
    d.getMonth() === referencia.getMonth()
  );
}

function obtenerUltimos7Dias(referencia) {
  const dias = [];
  const nombresCortos = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(referencia);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);

    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

    dias.push({
      clave,
      etiqueta: `${nombresCortos[d.getDay()]} ${d.getDate()}`,
      total: 0
    });
  }
  return dias;
}

export default function DashboardPage() {
  const [vehiculos, setVehiculos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [activos, setActivos] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let activo = true;

    const cargarMetricas = async () => {
      setCargando(true);
      try {
        const [resVeh, resHist, resAct, resPend, resRes] = await Promise.allSettled([
          api.get('/vehiculos'),
          api.get('/alquileres/historial'),
          api.get('/alquileres/activos'),
          api.get('/alquileres/pendientes'),
          listarTodasLasReservas()
        ]);

        if (!activo) return;

        if (resVeh.status === 'fulfilled') {
          const data = resVeh.value.data;
          setVehiculos(Array.isArray(data) ? data : data?.vehiculos || []);
        }
        if (resHist.status === 'fulfilled') {
          setHistorial(resHist.value.data?.alquileres || []);
        }
        if (resAct.status === 'fulfilled') {
          setActivos(resAct.value.data?.alquileres || []);
        }
        if (resPend.status === 'fulfilled') {
          setPendientes(resPend.value.data?.alquileres || []);
        }
        if (resRes.status === 'fulfilled') {
          setReservas(Array.isArray(resRes.value) ? resRes.value : []);
        }
      } catch (err) {
        if (activo) console.error('Error cargando métricas:', err);
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarMetricas();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const metricas = useMemo(() => {
    const ahora = new Date();
    const diasSemana = obtenerUltimos7Dias(ahora);
    const mapaDias = new Map(diasSemana.map((d) => [d.clave, d]));

    // Unificamos alquileres finalizados + activos para ingresos y ranking
    const todosAlquileres = [...historial, ...activos];

    let gananciasMes = 0;
    let gananciasSemana = 0;
    let gananciasTotales = 0;

    const conteoPorVehiculo = new Map();

    todosAlquileres.forEach((alq) => {
      const monto = Number(alq.total_final ?? alq.monto_total ?? 0);
      const fechaRef = alq.fecha_devolucion || alq.fecha_entrega || alq.fecha_inicio;

      gananciasTotales += monto;

      if (esMismoMes(fechaRef, ahora)) {
        gananciasMes += monto;
      }

      if (fechaRef) {
        const d = new Date(fechaRef);
        if (!Number.isNaN(d.getTime())) {
          const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
            2,
            '0'
          )}-${String(d.getDate()).padStart(2, '0')}`;
          if (mapaDias.has(clave)) {
            mapaDias.get(clave).total += monto;
            gananciasSemana += monto;
          }
        }
      }

      const veh = alq.vehiculo;
      const vehId = veh?.id || alq.vehiculo_id;
      if (vehId) {
        const previo = conteoPorVehiculo.get(vehId) || {
          id: vehId,
          nombre: veh ? `${veh.marca} ${veh.modelo}` : `Vehículo #${vehId}`,
          placa: veh?.placa || '—',
          cantidad: 0,
          ingresos: 0
        };
        previo.cantidad += 1;
        previo.ingresos += monto;
        conteoPorVehiculo.set(vehId, previo);
      }
    });

    // Si aún no hay alquileres registrados, respaldamos el ranking con reservas
    if (conteoPorVehiculo.size === 0 && reservas.length > 0) {
      reservas.forEach((r) => {
        if (r.estado === 'CANCELADA') return;
        const veh = r.vehiculo;
        const vehId = veh?.id || r.vehiculo_id;
        if (!vehId) return;
        const previo = conteoPorVehiculo.get(vehId) || {
          id: vehId,
          nombre: veh ? `${veh.marca} ${veh.modelo}` : `Vehículo #${vehId}`,
          placa: veh?.placa || '—',
          cantidad: 0,
          ingresos: 0
        };
        previo.cantidad += 1;
        previo.ingresos += Number(r.total || 0);
        conteoPorVehiculo.set(vehId, previo);
      });
    }

    const q = busqueda.trim().toLowerCase();
    const topVehiculos = Array.from(conteoPorVehiculo.values())
      .filter(
        (item) =>
          !q ||
          item.nombre.toLowerCase().includes(q) ||
          item.placa.toLowerCase().includes(q)
      )
      .sort((a, b) => b.cantidad - a.cantidad || b.ingresos - a.ingresos)
      .slice(0, 5);

    const maxAlquileresVehiculo = Math.max(1, ...topVehiculos.map((v) => v.cantidad));
    const maxIngresoDia = Math.max(1, ...diasSemana.map((d) => d.total));

    // Conteo por estado de flota
    const estados = {
      DISPONIBLE: 0,
      ALQUILADA: 0,
      RESERVADA: 0,
      MANTENIMIENTO: 0
    };

    vehiculos.forEach((v) => {
      const est = String(v.estado || '').toUpperCase();
      if (Object.prototype.hasOwnProperty.call(estados, est)) {
        estados[est] += 1;
      }
    });

    const reservasPorConfirmar = reservas.filter((r) => r.estado === 'RESERVADA').length;

    return {
      gananciasMes,
      gananciasSemana,
      gananciasTotales,
      diasSemana,
      maxIngresoDia,
      topVehiculos,
      maxAlquileresVehiculo,
      estados,
      reservasPorConfirmar
    };
  }, [vehiculos, historial, activos, reservas, busqueda]);

  // Cálculo de segmentos para gráfico circular (SVG Donut)
  const totalFlota = Math.max(1, vehiculos.length);
  const segmentosFlota = [
    { label: 'Disponibles', valor: metricas.estados.DISPONIBLE, color: '#10b981' },
    { label: 'Alquilados', valor: metricas.estados.ALQUILADA, color: '#3b82f6' },
    { label: 'Reservados', valor: metricas.estados.RESERVADA, color: '#f59e0b' },
    { label: 'Mantenimiento', valor: metricas.estados.MANTENIMIENTO, color: '#ef4444' }
  ];

  const radio = 46;
  const circunferencia = 2 * Math.PI * radio;
  let acumulado = 0;

  const acciones = (
    <button
      type="button"
      className="rc-btn-primary"
      onClick={() => setRecarga((n) => n + 1)}
      disabled={cargando}
    >
      <RefreshCw size={14} />
      <span>{cargando ? 'Actualizando...' : 'Actualizar métricas'}</span>
    </button>
  );

  return (
    <AdminPanelLayout
      titulo="Dashboard"
      subtitulo="Resumen operativo, ingresos y rendimiento de tu flota."
      busqueda={busqueda}
      onBusquedaChange={setBusqueda}
      placeholderBusqueda="Filtrar vehículo en el ranking..."
      notificacionesCount={metricas.reservasPorConfirmar}
      acciones={acciones}
    >
      {/* 1. Tarjetas KPI */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="p-3 h-100"
            style={{
              backgroundColor: '#0f222e',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              borderRadius: '12px'
            }}
          >
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span style={{ color: '#7f95a5', fontSize: '0.82rem', fontWeight: 600 }}>
                Ganancias del mes
              </span>
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  color: '#10b981',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <DollarSign size={17} />
              </span>
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#f1f5f9' }}>
              {cargando ? '...' : formatearBs(metricas.gananciasMes)}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#34d399', marginTop: '6px' }}>
              Esta semana: {formatearBs(metricas.gananciasSemana)}
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="p-3 h-100"
            style={{
              backgroundColor: '#0f222e',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              borderRadius: '12px'
            }}
          >
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span style={{ color: '#7f95a5', fontSize: '0.82rem', fontWeight: 600 }}>
                Flota disponible
              </span>
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  backgroundColor: 'rgba(59, 130, 246, 0.15)',
                  color: '#3b82f6',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Car size={17} />
              </span>
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#f1f5f9' }}>
              {cargando ? '...' : `${metricas.estados.DISPONIBLE} / ${vehiculos.length}`}
            </div>
            <Link
              to="/dashboard/admin/vehiculos"
              style={{
                fontSize: '0.78rem',
                color: '#7f95a5',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '6px'
              }}
            >
              <span>Ver inventario completo</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="p-3 h-100"
            style={{
              backgroundColor: '#0f222e',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              borderRadius: '12px'
            }}
          >
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span style={{ color: '#7f95a5', fontSize: '0.82rem', fontWeight: 600 }}>
                Alquileres activos
              </span>
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  color: '#f59e0b',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <KeyRound size={17} />
              </span>
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#f1f5f9' }}>
              {cargando ? '...' : activos.length}
            </div>
            <Link
              to="/dashboard/alquileres-pendientes"
              style={{
                fontSize: '0.78rem',
                color: '#fbbf24',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '6px'
              }}
            >
              <span>{pendientes.length} pendientes de entrega</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="p-3 h-100"
            style={{
              backgroundColor: '#0f222e',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              borderRadius: '12px'
            }}
          >
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span style={{ color: '#7f95a5', fontSize: '0.82rem', fontWeight: 600 }}>
                Reservas por confirmar
              </span>
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  backgroundColor: 'rgba(139, 92, 246, 0.16)',
                  color: '#a78bfa',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <CalendarCheck size={17} />
              </span>
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#f1f5f9' }}>
              {cargando ? '...' : metricas.reservasPorConfirmar}
            </div>
            <Link
              to="/dashboard/reservas"
              style={{
                fontSize: '0.78rem',
                color: '#7f95a5',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '6px'
              }}
            >
              <span>Ir a reservas ({reservas.length} total)</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Gráfico de ingresos de la semana + Estado de flota */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-8">
          <div
            className="p-4 h-100"
            style={{
              backgroundColor: '#0f222e',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              borderRadius: '12px'
            }}
          >
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
              <div>
                <h5 className="mb-1 fw-bold" style={{ color: '#f1f5f9', fontSize: '1.02rem' }}>
                  Ingresos de los últimos 7 días
                </h5>
                <span style={{ color: '#7f95a5', fontSize: '0.8rem' }}>
                  Total acumulado histórico: {formatearBs(metricas.gananciasTotales)}
                </span>
              </div>

              <span
                className="d-inline-flex align-items-center gap-1 px-2 py-1"
                style={{
                  borderRadius: '8px',
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  color: '#34d399',
                  fontSize: '0.78rem',
                  fontWeight: 600
                }}
              >
                <TrendingUp size={14} />
                <span>Semana: {formatearBs(metricas.gananciasSemana)}</span>
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: '12px',
                alignItems: 'end',
                height: '190px',
                paddingTop: '20px'
              }}
            >
              {metricas.diasSemana.map((dia) => {
                const porcentaje =
                  dia.total > 0
                    ? Math.max(12, Math.round((dia.total / metricas.maxIngresoDia) * 100))
                    : 6;

                return (
                  <div
                    key={dia.clave}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      height: '100%',
                      justifyContent: 'flex-end',
                      gap: '8px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.7rem',
                        color: dia.total > 0 ? '#34d399' : '#7f95a5',
                        fontWeight: 600,
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {dia.total > 0 ? `Bs ${Math.round(dia.total)}` : '0'}
                    </span>

                    <div
                      style={{
                        width: '100%',
                        maxWidth: '42px',
                        height: `${porcentaje}%`,
                        borderRadius: '8px 8px 4px 4px',
                        background:
                          dia.total > 0
                            ? 'linear-gradient(180deg, #10b981 0%, #059669 100%)'
                            : 'rgba(148, 163, 184, 0.14)',
                        transition: 'height 0.35s ease'
                      }}
                      title={`${dia.etiqueta}: ${formatearBs(dia.total)}`}
                    />

                    <span style={{ fontSize: '0.75rem', color: '#7f95a5', whiteSpace: 'nowrap' }}>
                      {dia.etiqueta}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div
            className="p-4 h-100 d-flex flex-column justify-content-between"
            style={{
              backgroundColor: '#0f222e',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              borderRadius: '12px'
            }}
          >
            <div>
              <h5 className="mb-1 fw-bold" style={{ color: '#f1f5f9', fontSize: '1.02rem' }}>
                Estado de la flota
              </h5>
              <span style={{ color: '#7f95a5', fontSize: '0.8rem' }}>
                Distribución actual de {vehiculos.length} vehículos
              </span>
            </div>

            <div className="d-flex justify-content-center my-3 position-relative">
              <svg width="130" height="130" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radio}
                  fill="transparent"
                  stroke="rgba(148, 163, 184, 0.15)"
                  strokeWidth="12"
                />
                {vehiculos.length > 0 &&
                  segmentosFlota.map((seg) => {
                    if (seg.valor === 0) return null;
                    const longitud = (seg.valor / totalFlota) * circunferencia;
                    const offset = -acumulado;
                    acumulado += longitud;
                    return (
                      <circle
                        key={seg.label}
                        cx="60"
                        cy="60"
                        r={radio}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="12"
                        strokeDasharray={`${longitud} ${circunferencia}`}
                        strokeDashoffset={offset}
                        transform="rotate(-90 60 60)"
                      />
                    );
                  })}
              </svg>

              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <strong style={{ fontSize: '1.25rem', color: '#f1f5f9', lineHeight: 1 }}>
                  {vehiculos.length}
                </strong>
                <small style={{ color: '#7f95a5', fontSize: '0.7rem' }}>Total</small>
              </div>
            </div>

            <div className="d-flex flex-column gap-2">
              {segmentosFlota.map((seg) => (
                <div
                  key={seg.label}
                  className="d-flex justify-content-between align-items-center"
                  style={{ fontSize: '0.82rem' }}
                >
                  <span className="d-inline-flex align-items-center gap-2" style={{ color: '#cbd5e1' }}>
                    <span
                      style={{
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        backgroundColor: seg.color,
                        display: 'inline-block'
                      }}
                    />
                    {seg.label}
                  </span>
                  <strong style={{ color: '#f1f5f9' }}>{seg.valor}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Ranking de vehículos más alquilados */}
      <div
        className="p-4"
        style={{
          backgroundColor: '#0f222e',
          border: '1px solid rgba(148, 163, 184, 0.14)',
          borderRadius: '12px'
        }}
      >
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Award size={18} color="#10b981" />
            <h5 className="mb-0 fw-bold" style={{ color: '#f1f5f9', fontSize: '1.02rem' }}>
              Vehículos más alquilados
            </h5>
          </div>
          <Link to="/dashboard/alquileres-historial" className="rc-link-accent" style={{ fontSize: '0.82rem' }}>
            Ver historial completo
          </Link>
        </div>

        {cargando ? (
          <p style={{ color: '#7f95a5', margin: 0 }}>Calculando ranking...</p>
        ) : metricas.topVehiculos.length === 0 ? (
          <p style={{ color: '#7f95a5', margin: 0 }}>
            Aún no hay alquileres o reservas suficientes para generar el ranking.
          </p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {metricas.topVehiculos.map((item, idx) => {
              const ancho = Math.max(
                10,
                Math.round((item.cantidad / metricas.maxAlquileresVehiculo) * 100)
              );
              return (
                <div key={item.id}>
                  <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <span
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          backgroundColor:
                            idx === 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.12)',
                          color: idx === 0 ? '#34d399' : '#cbd5e1',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {idx + 1}
                      </span>
                      <strong style={{ color: '#f1f5f9', fontSize: '0.9rem' }}>{item.nombre}</strong>
                      <span style={{ color: '#7f95a5', fontSize: '0.78rem' }}>({item.placa})</span>
                    </div>

                    <div className="d-flex align-items-center gap-3" style={{ fontSize: '0.82rem' }}>
                      <span style={{ color: '#34d399', fontWeight: 600 }}>
                        {item.cantidad} {item.cantidad === 1 ? 'alquiler' : 'alquileres'}
                      </span>
                      <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
                        {formatearBs(item.ingresos)}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      width: '100%',
                      height: '8px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(148, 163, 184, 0.12)',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: `${ancho}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background:
                          idx === 0
                            ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                            : '#3b82f6',
                        transition: 'width 0.35s ease'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminPanelLayout>
  );
}