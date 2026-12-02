import { useState, useEffect, useMemo } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import api from '../../services/api';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';
import UsuarioModal from '../../components/modals/UsuarioModal';

const POR_PAGINA = 5;

export default function AdminUsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    let activo = true;
    const cargarUsuarios = async () => {
      setCargando(true);
      try {
        const res = await api.get('/usuarios');
        if (!activo) return;
        setUsuarios(Array.isArray(res.data?.usuarios) ? res.data.usuarios : []);
      } catch (err) {
        if (!activo) return;
        setError(err.response?.data?.error || 'No se pudieron cargar los usuarios.');
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargarUsuarios();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return usuarios;
    return usuarios.filter(
      (u) =>
        String(u.nombre || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.rol || '').toLowerCase().includes(q)
    );
  }, [usuarios, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const usuariosPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return filtrados.slice(inicio, inicio + POR_PAGINA);
  }, [filtrados, paginaSegura]);

  const abrirNuevoModal = () => {
    setError('');
    setExito('');
    setUsuarioSeleccionado(null);
    setModalAbierto(true);
  };

  const iniciarEdicion = (u) => {
    setError('');
    setExito('');
    setUsuarioSeleccionado(u);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setUsuarioSeleccionado(null);
  };

  const handleGuardadoModal = (textoExito) => {
    setExito(textoExito || 'Operación realizada con éxito.');
    setRecarga((n) => n + 1);
    setTimeout(() => setExito(''), 3000);
  };

  const handleEliminar = async (u) => {
    if (!window.confirm(`¿Eliminar al usuario "${u.nombre}" (${u.email})?`)) return;

    setError('');
    setExito('');
    try {
      await api.delete(`/usuarios/${u.id}`);
      if (usuarioSeleccionado?.id === u.id) {
        setUsuarioSeleccionado(null);
      }
      setExito('Usuario eliminado exitosamente.');
      setRecarga((n) => n + 1);
      setTimeout(() => setExito(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar el usuario.');
    }
  };

  const acciones = (
    <button type="button" className="rc-btn-primary" onClick={abrirNuevoModal}>
      <Plus size={15} />
      <span>Nuevo usuario</span>
    </button>
  );

  return (
    <AdminPanelLayout
      titulo="Gestión de usuarios"
      subtitulo="Crea, edita, activa/desactiva o elimina cuentas de clientes, empleados y administradores."
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar usuario por nombre, correo o rol..."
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
                <th>Nombre / Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando usuarios...
                  </td>
                </tr>
              ) : usuariosPaginados.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>
                    No hay usuarios registrados.
                  </td>
                </tr>
              ) : (
                usuariosPaginados.map((u, idx) => {
                  const numeroFila = (paginaSegura - 1) * POR_PAGINA + idx + 1;
                  return (
                    <tr key={u.id}>
                      <td>
                        <strong>{numeroFila}</strong>
                      </td>
                      <td>
                        <div className="rc-link-accent">{u.nombre}</div>
                        <small style={{ color: '#7f95a5' }}>{u.email}</small>
                      </td>
                      <td>{u.rol}</td>
                      <td>{u.activo ? 'ACTIVO' : 'INACTIVO'}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="rc-icon-btn"
                            title="Editar"
                            onClick={() => iniciarEdicion(u)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="rc-icon-btn danger"
                            title="Eliminar"
                            onClick={() => handleEliminar(u)}
                          >
                            <Trash2 size={15} />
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

      <UsuarioModal
        key={modalAbierto ? (usuarioSeleccionado?.id ?? 'nuevo') : 'cerrado'}
        abierto={modalAbierto}
        usuario={usuarioSeleccionado}
        onCerrar={cerrarModal}
        onGuardado={handleGuardadoModal}
      />
    </AdminPanelLayout>
  );
}