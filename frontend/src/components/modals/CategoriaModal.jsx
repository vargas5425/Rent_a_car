import { useState } from 'react';
import api from '../../services/api';

export default function CategoriaModal({ abierto, onCerrar, onGuardado }) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [errorModal, setErrorModal] = useState('');
  const [guardando, setGuardando] = useState(false);

  if (!abierto) return null;

  const handleCerrar = () => {
    if (guardando) return;
    setErrorModal('');
    setNombre('');
    setDescripcion('');
    onCerrar?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorModal('');

    if (!nombre.trim()) {
      setErrorModal('El nombre de la categoría es obligatorio.');
      return;
    }

    setGuardando(true);
    try {
      await api.post('/categorias', {
        nombre: nombre.trim(),
        descripcion: descripcion.trim()
      });
      setNombre('');
      setDescripcion('');
      await onGuardado?.('Categoría creada exitosamente.');
      onCerrar?.();
    } catch (err) {
      setErrorModal(err.response?.data?.error || 'No se pudo crear la categoría.');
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
            <h5 className="modal-title fw-bold">Nueva categoría</h5>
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
                <label className="form-label fw-semibold">Nombre</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej. SUV, Sedan, Pickup"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  disabled={guardando}
                  required
                />
              </div>

              <div className="mb-0">
                <label className="form-label fw-semibold">
                  Descripción <span style={{ color: '#7f95a5' }}>(Opcional)</span>
                </label>
                <textarea
                  rows="3"
                  className="form-control"
                  placeholder="Descripción breve de la categoría..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  disabled={guardando}
                />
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
                {guardando ? 'Guardando...' : 'Crear categoría'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}