import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registrarPago } from './RegistrarPago.js';
import { sequelize } from '../../infrastructure/models/index.js';
import AlquileresRepository from '../../infrastructure/repositories/AlquileresRepository.js';
import PagoRepository from '../../infrastructure/repositories/PagoRepository.js';
import ReservaRepository from '../../infrastructure/repositories/ReservaRepository.js';

vi.mock('../../infrastructure/models/index.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    sequelize: {
      ...actual.sequelize,
      transaction: vi.fn(async (cb) => cb({ LOCK: { UPDATE: 'UPDATE' } }))
    }
  };
});

vi.mock('../../infrastructure/repositories/AlquileresRepository.js');
vi.mock('../../infrastructure/repositories/PagoRepository.js');
vi.mock('../../infrastructure/repositories/ReservaRepository.js');
vi.mock('../../index.js', () => ({
  io: { emit: vi.fn() }
}));

describe('RegistrarPago - Test Unitario', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Rechaza pagos con monto menor o igual a 0 o tipo inválido', async () => {
    await expect(
      registrarPago(1, { monto: 0, tipo: 'ANTICIPO', metodo_pago: 'EFECTIVO' })
    ).rejects.toThrow();

    await expect(
      registrarPago(1, { monto: -50, tipo: 'ANTICIPO', metodo_pago: 'EFECTIVO' })
    ).rejects.toThrow();

    await expect(
      registrarPago(1, { monto: 100, tipo: 'INVALIDO', metodo_pago: 'EFECTIVO' })
    ).rejects.toThrow();
  });

  it('Registra pago parcial y calcula correctamente total pagado y saldo pendiente', async () => {
    AlquileresRepository.buscarPorId.mockResolvedValue({
      id: 1,
      reserva_id: 10,
      estado: 'ACTIVO',
      monto_total: 1000,
      deposito_garantia: 200
    });
    PagoRepository.calcularTotalPagado.mockResolvedValue(300);
    PagoRepository.crear.mockResolvedValue({ id: 55, monto: 200 });

    const res = await registrarPago(1, {
      monto: 200,
      tipo: 'PAGO_PARCIAL',
      metodo_pago: 'QR'
    });

    // Saldo pendiente inicial: 1000 - 300 - 200 = 500 -> tras pagar 200 queda 300 (nunca negativo)
    expect(res.resumen_pagos.total_pagado).toBe(500);
    expect(res.resumen_pagos.saldo_pendiente).toBe(300);
    expect(res.resumen_pagos.saldo_pendiente).toBeGreaterThanOrEqual(0);
  });

  it('Impide registrar un pago que exceda el saldo pendiente', async () => {
    AlquileresRepository.buscarPorId.mockResolvedValue({
      id: 1,
      reserva_id: 10,
      estado: 'ACTIVO',
      monto_total: 500,
      deposito_garantia: 0
    });
    PagoRepository.calcularTotalPagado.mockResolvedValue(400);

    await expect(
      registrarPago(1, { monto: 150, tipo: 'TOTAL', metodo_pago: 'EFECTIVO' })
    ).rejects.toThrow(/excede el saldo pendiente/i);
  });

  it('Marca la reserva como FINALIZADA cuando el saldo llega a 0 y la reserva está DEVUELTA', async () => {
    AlquileresRepository.buscarPorId.mockResolvedValue({
      id: 1,
      reserva_id: 10,
      estado: 'ACTIVO',
      monto_total: 500,
      deposito_garantia: 0
    });
    PagoRepository.calcularTotalPagado.mockResolvedValue(200);
    PagoRepository.crear.mockResolvedValue({ id: 56, monto: 300 });
    ReservaRepository.buscarPorIdTransaccional.mockResolvedValue({
      id: 10,
      estado: 'DEVUELTA'
    });

    const res = await registrarPago(1, {
      monto: 300,
      tipo: 'TOTAL',
      metodo_pago: 'TRANSFERENCIA'
    });

    expect(res.resumen_pagos.saldo_pendiente).toBe(0);
    expect(ReservaRepository.cambiarEstadoTransaccional).toHaveBeenCalledWith(
      10,
      'FINALIZADA',
      expect.any(Object)
    );
    expect(res.reserva_finalizada).toEqual({ id: 10, estado: 'FINALIZADA' });
  });
});