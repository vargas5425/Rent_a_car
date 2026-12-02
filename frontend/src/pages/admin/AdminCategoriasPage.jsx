import { useState, useEffect, useMemo } from 'react';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';
import CategoriaModal from '../../components/modals/CategoriaModal';

const POR_PAGINA = 5;

export default function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    let activo = true;
    const cargarCategorias = async () => {
      setCargando(true);
      try {
        const res = await api.get('/categorias');
        if (!activo) return;
        setCategorias(Array.isArray(res.data) ? res.data : res.data?.categorias || []);
      } catch (err) {
        if (!activo) return;
        setError(err.response?.data?.error || 'No se pudieron cargar las categorías.');
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargarCategorias();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return categorias;
    return categorias.filter(
      (c) =>
        String(c.nombre || '').toLowerCase().includes(q) ||
        String(c.descripcion || '').toLowerCase().includes(q)
    );
  }, [categorias, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const categoriasPaginadas = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return filtradas.slice(inicio, inicio + POR_PAGINA);
  }, [filtradas, paginaSegura]);

  const handleGuardadoModal = (textoExito) => {
    setExito(textoExito || 'Categoría creada exitosamente.');
    setRecarga((n) => n + 1);
    setTimeout(() => setExito(''), 3000);
  };

  const acciones = (
    <button
      type="button"
      className="rc-btn-primary"
      onClick={() => setModalAbierto(true)}
    >
      <Plus size={15} />
      <span>Nueva categoría</span>
    </button>
  );

  return (
    <AdminPanelLayout
      titulo="Categorías de vehículos"
      subtitulo="Crea y organiza las categorías para clasificar los vehículos del inventario."
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar categoría..."
      acciones={acciones}
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {exito && <div className="alert alert-success">{exito}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Nombre</th>
                <th>Descripción</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="3" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando categorías...
                  </td>
                </tr>
              ) : categoriasPaginadas.length === 0 ? (
                <tr>
                  <td colSpan="3" style={{ textAlign: 'center', padding: '32px' }}>
                    No hay categorías registradas.
                  </td>
                </tr>
              ) : (
                categoriasPaginadas.map((cat, idx) => {
                  const numeroFila = (paginaSegura - 1) * POR_PAGINA + idx + 1;
                  return (
                    <tr key={cat.id}>
                      <td>
                        <strong>{numeroFila}</strong>
                      </td>
                      <td>
                        <span className="rc-link-accent">{cat.nombre}</span>
                      </td>
                      <td>{cat.descripcion || '—'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filtradas.length > POR_PAGINA && (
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

      <CategoriaModal
        key={modalAbierto ? 'abierto' : 'cerrado'}
        abierto={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
        onGuardado={handleGuardadoModal}
      />
    </AdminPanelLayout>
  );
}