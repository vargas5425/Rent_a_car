function formatearFecha(fecha) {
  if (!fecha) return 'Sin registrar';
  const valor = new Date(fecha);
  return Number.isNaN(valor.getTime()) ? 'Fecha inválida' : valor.toLocaleString('es-BO');
}

function formatearMonto(monto) {
  return `Bs ${Number(monto ?? 0).toFixed(2)}`;
}

export default function DetalleAlquilerModal({ alquiler, onCerrar }) {
  if (!alquiler) return null;

  return (
    <div
      className="modal d-block"
      tabIndex={-1}
      style={{
        backgroundColor: 'rgba(0,0,0,0.65)',
        zIndex: 1050
      }}
      onClick={onCerrar}
    >
      <div
        className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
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
              Detalles del alquiler N° {alquiler.id}
            </h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onCerrar}
            />
          </div>

          <div className="modal-body">
            <div className="row g-2 mb-3">
              <div className="col-sm-6">
                <strong>Fecha entrega:</strong> {formatearFecha(alquiler.fecha_entrega)}
              </div>
              <div className="col-sm-6">
                <strong>Fecha devolución:</strong> {formatearFecha(alquiler.fecha_devolucion)}
              </div>
              <div className="col-sm-6">
                <strong>Km inicial:</strong> {alquiler.kilometraje_inicial ?? '—'} km
              </div>
              <div className="col-sm-6">
                <strong>Km final:</strong> {alquiler.kilometraje_final ?? '—'} km
              </div>
              <div className="col-sm-6">
                <strong>Combustible inicial:</strong> {alquiler.combustible_inicial ?? '—'}%
              </div>
              <div className="col-sm-6">
                <strong>Combustible final:</strong> {alquiler.combustible_final ?? '—'}%
              </div>
              <div className="col-12">
                <strong>Observaciones devolución:</strong>{' '}
                {alquiler.observaciones_devolucion || 'Sin observaciones'}
              </div>
            </div>

            <div
              className="row g-2 mb-3 p-3 rounded"
              style={{ backgroundColor: '#122836' }}
            >
              <div className="col-sm-6 col-lg-3">
                <small style={{ color: '#7f95a5' }} className="d-block">
                  Total final
                </small>
                <strong>{formatearMonto(alquiler.total_final)}</strong>
              </div>
              <div className="col-sm-6 col-lg-3">
                <small style={{ color: '#7f95a5' }} className="d-block">
                  Garantía
                </small>
                <strong>{formatearMonto(alquiler.deposito_garantia)}</strong>
              </div>
              <div className="col-sm-6 col-lg-3">
                <small style={{ color: '#7f95a5' }} className="d-block">
                  Total pagado
                </small>
                <strong>{formatearMonto(alquiler.total_pagado)}</strong>
              </div>
              <div className="col-sm-6 col-lg-3">
                <small style={{ color: '#7f95a5' }} className="d-block">
                  Saldo pendiente
                </small>
                <strong>{formatearMonto(alquiler.saldo_pendiente)}</strong>
              </div>
            </div>

            <h6 className="fw-bold mb-2">Cargos adicionales</h6>
            {alquiler.cargos_adicionales?.length > 0 ? (
              <ul className="list-group mb-3">
                {alquiler.cargos_adicionales.map((c) => (
                  <li
                    key={c.id}
                    className="list-group-item d-flex justify-content-between"
                    style={{ backgroundColor: '#122836', color: '#f1f5f9' }}
                  >
                    <span>
                      {c.tipo ? `[${c.tipo}] ` : ''}
                      {c.descripcion}
                    </span>
                    <strong>{formatearMonto(c.monto)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: '#7f95a5' }} className="mb-3">
                Sin cargos adicionales.
              </p>
            )}

            <h6 className="fw-bold mb-2">Pagos registrados</h6>
            {alquiler.pagos?.length > 0 ? (
              <ul className="list-group">
                {alquiler.pagos.map((p) => (
                  <li
                    key={p.id}
                    className="list-group-item d-flex justify-content-between align-items-center"
                    style={{ backgroundColor: '#122836', color: '#f1f5f9' }}
                  >
                    <div>
                      <span className="badge bg-secondary me-2">{p.tipo}</span>
                      <span>{p.metodo_pago}</span>
                      <small style={{ color: '#7f95a5' }} className="ms-2">
                        ({formatearFecha(p.fecha_pago)})
                      </small>
                    </div>
                    <strong>{formatearMonto(p.monto)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: '#7f95a5' }} className="mb-0">
                Sin pagos registrados.
              </p>
            )}
          </div>

          <div
            className="modal-footer"
            style={{ borderTopColor: 'rgba(148,163,184,0.15)' }}
          >
            <button
              type="button"
              className="rc-btn-outline"
              onClick={onCerrar}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}