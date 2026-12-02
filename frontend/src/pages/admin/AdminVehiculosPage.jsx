import { useState, useEffect, useMemo } from 'react';
import { Pencil, Trash2, Plus, Search } from 'lucide-react';
import api from '../../services/api';
import { obtenerUrlImagen } from '../../utils/imagenes';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';
import VehiculoModal from '../../components/modals/VehiculoModal';

const POR_PAGINA = 5;
const ESTADOS_VEHICULO = ['TODOS', 'DISPONIBLE', 'RESERVADA', 'ALQUILADA', 'MANTENIMIENTO'];

export default function AdminVehiculosPage() {
  const [vehiculos, setVehiculos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('TODOS');
  const [cargando, setCargando] = useState(true);
  const [paginaActual, setPaginaActual] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [vehiculoSeleccionado, setVehiculoSeleccionado] = useState(null);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let activo = true;
    const cargarDatos = async () => {
      setCargando(true);
      try {
        const [resVeh, resCat] = await Promise.all([
          api.get('/vehiculos'),
          api.get('/categorias')
        ]);
        if (!activo) return;
        const listaVeh = Array.isArray(resVeh.data) ? resVeh.data : resVeh.data?.vehiculos || [];
        const listaCat = Array.isArray(resCat.data) ? resCat.data : resCat.data?.categorias || [];
        setVehiculos(listaVeh);
        setCategorias(listaCat);
      } catch (err) {
        if (activo) console.error(err);
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargarDatos();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const mostrarMensajeTemporal = (texto) => {
    setMensaje(texto);
    setTimeout(() => setMensaje(''), 3000);
  };

  const abrirModalCrear = () => {
    setVehiculoSeleccionado(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (auto) => {
    setVehiculoSeleccionado(auto);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setVehiculoSeleccionado(null);
  };

  const handleGuardadoModal = (textoExito) => {
    mostrarMensajeTemporal(textoExito);
    setRecarga((n) => n + 1);
  };

  const handleEliminar = async (id) => {
    if (window.confirm('¿Seguro que deseas eliminar este vehículo?')) {
      try {
        await api.delete(`/vehiculos/${id}`);
        mostrarMensajeTemporal('Vehículo eliminado correctamente.');
        setRecarga((n) => n + 1);
      } catch (err) {
        alert(err.response?.data?.error || 'Error al eliminar');
      }
    }
  };

  const vehiculosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return vehiculos.filter((auto) => {
      const coincideEstado =
        estadoFiltro === 'TODOS' || String(auto.estado || '').toUpperCase() === estadoFiltro;
      if (!coincideEstado) return false;
      if (!q) return true;
      return (
        String(auto.placa || '').toLowerCase().includes(q) ||
        String(auto.marca || '').toLowerCase().includes(q) ||
        String(auto.modelo || '').toLowerCase().includes(q)
      );
    });
  }, [vehiculos, busqueda, estadoFiltro]);

  const totalPaginas = Math.max(1, Math.ceil(vehiculosFiltrados.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const vehiculosPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return vehiculosFiltrados.slice(inicio, inicio + POR_PAGINA);
  }, [vehiculosFiltrados, paginaSegura]);

  const acciones = (
    <>
      <div className="position-relative d-flex align-items-center">
        <Search
          size={15}
          style={{
            position: 'absolute',
            left: '11px',
            color: '#7f95a5',
            pointerEvents: 'none'
          }}
        />
        <input
          type="text"
          className="rc-btn-outline"
          style={{
            backgroundColor: '#0f222e',
            paddingLeft: '32px',
            paddingRight: '12px',
            minWidth: '200px'
          }}
          placeholder="Buscar placa, marca..."
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPaginaActual(1);
          }}
        />
      </div>

      <select
        className="rc-btn-outline"
        style={{ backgroundColor: '#0f222e' }}
        value={estadoFiltro}
        onChange={(e) => {
          setEstadoFiltro(e.target.value);
          setPaginaActual(1);
        }}
      >
        {ESTADOS_VEHICULO.map((estado) => (
          <option key={estado} value={estado}>
            {estado === 'TODOS' ? 'Todos los estados' : estado}
          </option>
        ))}
      </select>

      <button type="button" className="rc-btn-primary" onClick={abrirModalCrear}>
        <Plus size={15} />
        <span>Nuevo Vehículo</span>
      </button>
    </>
  );

  return (
    <AdminPanelLayout
      titulo="Gestión de Vehículos"
      subtitulo="Filtra por estado o busca por placa, marca o modelo."
      notificacionesCount={0}
      acciones={acciones}
    >
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>Vehículo</th>
                <th>Placa</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando vehículos...
                  </td>
                </tr>
              ) : vehiculosPaginados.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>
                    No se encontraron vehículos con ese filtro.
                  </td>
                </tr>
              ) : (
                vehiculosPaginados.map((auto) => (
                  <tr key={auto.id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={obtenerUrlImagen(auto.imagen_url)}
                          alt={auto.modelo}
                          style={{
                            width: '48px',
                            height: '36px',
                            objectFit: 'cover',
                            borderRadius: '6px'
                          }}
                        />
                        <div>
                          <div className="rc-link-accent">
                            {auto.marca} {auto.modelo}
                          </div>
                          <small style={{ color: '#7f95a5' }}>Año: {auto.anio}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{auto.placa}</strong>
                    </td>
                    <td>{auto.categoria ? auto.categoria.nombre : 'N/A'}</td>
                    <td>{auto.estado}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="rc-icon-btn"
                        title="Editar"
                        onClick={() => abrirModalEditar(auto)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="rc-icon-btn danger"
                        title="Eliminar"
                        onClick={() => handleEliminar(auto.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {vehiculosFiltrados.length > POR_PAGINA && (
        <div className="rc-panel-pagination">
          <button
            type="button"
            className="rc-page-btn"
            disabled={paginaSegura === 1}
            onClick={() => setPaginaActual(paginaSegura - 1)}
          >
            Anterior
          </button>

          {Array.from({ length: totalPaginas }, (_, index) => index + 1).map((numeroPagina) => (
            <button
              key={numeroPagina}
              type="button"
              className={`rc-page-btn ${paginaSegura === numeroPagina ? 'active' : ''}`}
              onClick={() => setPaginaActual(numeroPagina)}
            >
              {numeroPagina}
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

      <VehiculoModal
        key={modalAbierto ? (vehiculoSeleccionado?.id ?? 'nuevo') : 'cerrado'}
        abierto={modalAbierto}
        vehiculo={vehiculoSeleccionado}
        categorias={categorias}
        onCerrar={cerrarModal}
        onGuardado={handleGuardadoModal}
      />
    </AdminPanelLayout>
  );
}