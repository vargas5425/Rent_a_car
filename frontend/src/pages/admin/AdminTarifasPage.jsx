import { useState, useEffect, useMemo, useCallback } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { tarifaService } from '../../services/tarifaService';
import api from '../../services/api';
import AdminPanelLayout from '../../components/layout/AdminPanelLayout/AdminPanelLayout';
import TarifaModal from '../../components/modals/TarifaModal';

const POR_PAGINA = 5;

export default function AdminTarifasPage() {
  const [tarifas, setTarifas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [vehiculos, setVehiculos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);

  const [editandoId, setEditandoId] = useState(null);
  const [precioEditado, setPrecioEditado] = useState('');

  useEffect(() => {
    let activo = true;
    const cargarDatos = async () => {
      try {
        const [resTarifas, resCategorias, resVehiculos] = await Promise.all([
          tarifaService.listar(),
          api.get('/categorias'),
          api.get('/vehiculos')
        ]);
        if (!activo) return;
        setTarifas(Array.isArray(resTarifas) ? resTarifas : []);
        setCategorias(Array.isArray(resCategorias.data) ? resCategorias.data : []);
        setVehiculos(Array.isArray(resVehiculos.data) ? resVehiculos.data : []);
      } catch (error) {
        if (activo) console.error('Error al cargar datos', error);
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargarDatos();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const getNombreCategoria = useCallback(
    (id) => {
      const cat = categorias.find((c) => c.id === id);
      return cat ? cat.nombre : `Categoría #${id}`;
    },
    [categorias]
  );

  const getNombreVehiculo = useCallback(
    (id) => {
      const v = vehiculos.find((veh) => veh.id === id);
      return v ? `${v.marca} ${v.modelo} (${v.placa})` : `Vehículo #${id}`;
    },
    [vehiculos]
  );

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return tarifas;
    return tarifas.filter((t) => {
      const aplicaA = t.categoria_id
        ? getNombreCategoria(t.categoria_id)
        : getNombreVehiculo(t.vehiculo_id);
      return (
        String(aplicaA).toLowerCase().includes(q) ||
        String(t.modalidad || '').toLowerCase().includes(q) ||
        String(t.precio || '').includes(q)
      );
    });
  }, [tarifas, busqueda, getNombreCategoria, getNombreVehiculo]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const tarifasPaginadas = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return filtradas.slice(inicio, inicio + POR_PAGINA);
  }, [filtradas, paginaSegura]);

  const handleGuardadoModal = (textoMensaje) => {
    setMensaje(textoMensaje || '¡Tarifa creada con éxito!');
    setRecarga((n) => n + 1);
    setTimeout(() => setMensaje(''), 3000);
  };

  const eliminarTarifa = async (id) => {
    if (window.confirm('¿Seguro que deseas eliminar esta tarifa?')) {
      try {
        await tarifaService.eliminar(id);
        setRecarga((n) => n + 1);
      } catch {
        alert('Error al eliminar');
      }
    }
  };

  const handleGuardarEdicion = async (id) => {
    try {
      await api.put(`/tarifas/${id}`, { precio: parseFloat(precioEditado) });
      setEditandoId(null);
      setRecarga((n) => n + 1);
    } catch {
      alert('Error al actualizar la tarifa');
    }
  };

  const acciones = (
    <button
      type="button"
      className="rc-btn-primary"
      onClick={() => setModalAbierto(true)}
    >
      <Plus size={15} />
      <span>Agregar tarifa</span>
    </button>
  );

  return (
    <AdminPanelLayout
      titulo="Gestión de Tarifas"
      subtitulo="Configura tarifas por categoría o vehículo según la modalidad de alquiler."
      busqueda={busqueda}
      onBusquedaChange={(val) => {
        setBusqueda(val);
        setPaginaActual(1);
      }}
      placeholderBusqueda="Buscar categoría, vehículo o modalidad..."
      acciones={acciones}
    >
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      <div className="rc-table-card">
        <div className="rc-table-wrap">
          <table className="rc-data-table">
            <thead>
              <tr>
                <th>Aplica a</th>
                <th>Modalidad</th>
                <th>Precio (Bs)</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>
                    Cargando tarifas...
                  </td>
                </tr>
              ) : tarifasPaginadas.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>
                    No hay tarifas registradas
                  </td>
                </tr>
              ) : (
                tarifasPaginadas.map((tarifa) => (
                  <tr key={tarifa.id}>
                    <td>
                      <span className="rc-link-accent">
                        {tarifa.categoria_id
                          ? `Categoría: ${getNombreCategoria(tarifa.categoria_id)}`
                          : `Vehículo: ${getNombreVehiculo(tarifa.vehiculo_id)}`}
                      </span>
                    </td>
                    <td>{tarifa.modalidad}</td>
                    <td>
                      {editandoId === tarifa.id ? (
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={precioEditado}
                          onChange={(e) => setPrecioEditado(e.target.value)}
                          min="1"
                          step="0.01"
                          style={{ width: '110px' }}
                        />
                      ) : (
                        <strong>Bs {Number(tarifa.precio).toFixed(2)}</strong>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {editandoId === tarifa.id ? (
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="rc-btn-primary"
                            onClick={() => handleGuardarEdicion(tarifa.id)}
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            className="rc-btn-outline"
                            onClick={() => setEditandoId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="rc-icon-btn"
                            title="Editar"
                            onClick={() => {
                              setEditandoId(tarifa.id);
                              setPrecioEditado(tarifa.precio);
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="rc-icon-btn danger"
                            title="Eliminar"
                            onClick={() => eliminarTarifa(tarifa.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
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

      <TarifaModal
        key={modalAbierto ? 'abierto' : 'cerrado'}
        abierto={modalAbierto}
        categorias={categorias}
        vehiculos={vehiculos}
        onCerrar={() => setModalAbierto(false)}
        onGuardado={handleGuardadoModal}
      />
    </AdminPanelLayout>
  );
}