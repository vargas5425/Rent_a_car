import { describe, it, expect, vi, beforeEach } from 'vitest';
import { construirCrearReserva } from './CrearReserva.js';
import TarifaRepository from '../../infrastructure/repositories/TarifaRepository.js';

vi.mock('../../infrastructure/repositories/TarifaRepository.js', () => ({
  default: {
    buscarPorVehiculo: vi.fn(),
    buscarPorCategoria: vi.fn()
  }
}));

describe('construirCrearReserva - Test Unitario', () => {
  const reservaRepo = {
    crearSiDisponible: vi.fn()
  };
  const vehiculoRepo = {
    findById: vi.fn(),
    update: vi.fn()
  };

  const crearReserva = construirCrearReserva({ reservaRepo, vehiculoRepo });

  beforeEach(() => {
    vi.clearAllMocks();
    vehiculoRepo.findById.mockResolvedValue({
      id: 7,
      categoria_id: 2,
      estado: 'DISPONIBLE',
      activo: true
    });
    TarifaRepository.buscarPorVehiculo.mockResolvedValue([
      { id: 1, modalidad: 'HORA', precio: 50 }
    ]);
  });

  it('Crea la reserva cuando el intervalo está disponible', async () => {
    const inicio = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const fin = new Date(Date.now() + 27 * 3600 * 1000).toISOString();

    reservaRepo.crearSiDisponible.mockResolvedValue({
      id: 101,
      vehiculo_id: 7,
      estado: 'RESERVADA',
      total: 150
    });

    const reserva = await crearReserva({
      usuarioId: 1,
      vehiculoId: 7,
      fechaInicio: inicio,
      fechaFin: fin,
      modalidad: 'HORA'
    });

    expect(reserva.id).toBe(101);
    expect(reservaRepo.crearSiDisponible).toHaveBeenCalledTimes(1);
    expect(vehiculoRepo.update).toHaveBeenCalledWith(7, { estado: 'RESERVADA' });
  });

  it('Rechaza con conflicto si la unidad ya está reservada en ese horario', async () => {
    const inicio = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const fin = new Date(Date.now() + 27 * 3600 * 1000).toISOString();

    reservaRepo.crearSiDisponible.mockResolvedValue(null);

    await expect(
      crearReserva({
        usuarioId: 2,
        vehiculoId: 7,
        fechaInicio: inicio,
        fechaFin: fin,
        modalidad: 'HORA'
      })
    ).rejects.toThrow(/ya está reservado en ese horario/i);

    expect(vehiculoRepo.update).not.toHaveBeenCalled();
  });
});