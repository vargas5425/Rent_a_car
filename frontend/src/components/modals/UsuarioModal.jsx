import { useState } from 'react';
import api from '../../services/api';

const FORM_INICIAL = {
  nombre: '',
  email: '',
  password: '',
  rol: 'CLIENTE',
  activo: true
};

function construirEstadoInicial(usuario) {
  if (!usuario) return { ...FORM_INICIAL };
  return {
    nombre: usuario.nombre || '',
    email: usuario.email || '',
    password: '',
    rol: usuario.rol || 'CLIENTE',
    activo: Boolean(usuario.activo)
  };
}

export default function UsuarioModal({ abierto, usuario, onCerrar, onGuardado }) {
  const esEdicion = Boolean(usuario?.id);

  const [formData, setFormData] = useState(() => construirEstadoInicial(usuario));
  const [errorModal, setErrorModal] = useState('');
  const [guardando, setGuardando] = useState(false);

  if (!abierto) return null;

  const handleCerrar = () => {
    if (guardando) return;
    setErrorModal('');
    onCerrar?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorModal('');
    setGuardando(true);

    try {
      if (esEdicion) {
        const payload = {
          nombre: formData.nombre.trim(),
          email: formData.email.trim(),
          rol: formData.rol,
          activo: Boolean(formData.activo)
        };
        if (formData.password.trim() !== '') {
          payload.password = formData.password;
        }
        await api.put(`/usuarios/${usuario.id}`, payload);
        await onGuardado?.('Usuario actualizado exitosamente.');
      } else {
        await api.post('/usuarios', {
          nombre: formData.nombre.trim(),
          email: formData.email.trim(),
          password: formData.password,
          rol: formData.rol,
          activo: Boolean(formData.activo)
        });
        await onGuardado?.('Usuario creado exitosamente.');
      }
      onCerrar?.();
    } catch (err) {
      setErrorModal(err.response?.data?.error || 'No se pudo guardar el usuario.');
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
        className="modal-dialog modal-dialog-centered"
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
            <h5 className="modal-title fw-bold">
              {esEdicion ? 'Editar usuario' : 'Nuevo usuario'}
            </h5>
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

              <div className="mb-3">
                <label className="form-label fw-semibold">Nombre completo</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  disabled={guardando}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Correo electrónico</label>
                <input
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={guardando}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Contraseña{' '}
                  {esEdicion && (
                    <span style={{ color: '#7f95a5' }}>(Dejar vacío para mantener)</span>
                  )}
                </label>
                <input
                  type="password"
                  className="form-control"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={guardando}
                  required={!esEdicion}
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Rol</label>
                <select
                  className="form-select"
                  value={formData.rol}
                  onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
                  disabled={guardando}
                >
                  <option value="CLIENTE">CLIENTE</option>
                  <option value="EMPLEADO">EMPLEADO</option>
                  <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                </select>
              </div>

              <div className="form-check mb-0">
                <input
                  id="usuarioActivo"
                  type="checkbox"
                  className="form-check-input"
                  checked={formData.activo}
                  onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
                  disabled={guardando}
                />
                <label htmlFor="usuarioActivo" className="form-check-label">
                  Usuario activo
                </label>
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
                {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear usuario'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}