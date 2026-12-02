import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registrarDevolucion } from './RegistrarDevolucion.js';
import AlquileresRepository from '../../infrastructure/repositories/AlquileresRepository.js';
import VehiculoRepository from '../../infrastructure/repositories/VehiculoRepository.js';
import CargoAdicionalRepository from '../../infrastructure/repositories/CargoAdicionalRepository.js';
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
vi.mock('../../infrastructure/repositories/VehiculoRepository.js');
vi.mock('../../infrastructure/repositories/CargoAdicionalRepository.js');
vi.mock('../../infrastructure/repositories/ReservaRepository.js');

describe('RegistrarDevolucion - Test Unitario', () => {
  const alquilerBase = {
    id: 1,
    reserva_id: 10,
    usuario_id: 5,
    vehiculo_id: 3,
    estado: 'ACTIVO',
    modalidad: 'HORA',
    precio_unitario: 40,
    monto_total: 160,
    deposito_garantia: 50,
    kilometraje_inicial: 1000,
    combustible_inicial: 100,
    fecha_entrega: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    fecha_fin: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
    fecha_devolucion: null
  };

  beforeEach(() => {
    vi.clearAllMocks();
    ReservaRepository.buscarPorIdTransaccional.mockResolvedValue({
      id: 10,
      usuario_id: 5,
      vehiculo_id: 3,
      estado: 'ENTREGADA'
    });
    AlquileresRepository.existeOtroAlquilerActivo.mockResolvedValue(false);
    AlquileresRepository.registrarDevolucion.mockResolvedValue({ id: 1 });
    CargoAdicionalRepository.crear.mockImplementation(async (data) => ({ id: 99, ...data }));
  });

  it('Pasa el vehículo a DISPONIBLE si no requiere mantenimiento', async () => {
    AlquileresRepository.buscarPorId.mockResolvedValue(alquilerBase);
    VehiculoRepository.findById.mockResolvedValue({ id: 3, estado: 'ALQUILADA' });
    CargoAdicionalRepository.calcularTotal.mockResolvedValue(0);

    const res = await registrarDevolucion(1, {
      kilometraje_final: 1050,
      combustible_final: 100,
      requiere_mantenimiento: false,
      observaciones_devolucion: 'Sin novedades'
    });

    expect(res.vehiculo.estado).toBe('DISPONIBLE');
    expect(res.reserva.estado).toBe('DEVUELTA');
    expect(VehiculoRepository.update).toHaveBeenCalledWith(
      3,
      { kilometraje_actual: 1050, estado: 'DISPONIBLE' },
      expect.any(Object)
    );
  });

  it('Pasa el vehículo a MANTENIMIENTO y suma cargos manuales si requiere mantenimiento', async () => {
    AlquileresRepository.buscarPorId.mockResolvedValue(alquilerBase);
    VehiculoRepository.findById.mockResolvedValue({ id: 3, estado: 'ALQUILADA' });
    CargoAdicionalRepository.calcularTotal.mockResolvedValue(150);

    const res = await registrarDevolucion(1, {
      kilometraje_final: 1080,
      combustible_final: 75,
      requiere_mantenimiento: true,
      observaciones_devolucion: 'Golpe leve en parachoques',
      cargos_manuales: [{ tipo: 'DANIO', descripcion: 'Rayón puerta', monto: 100 }]
    });

    expect(res.vehiculo.estado).toBe('MANTENIMIENTO');
    expect(res.total_cargos).toBe(150);
    // Base 160 + cargos 150 = 310; menos garantía 50 = 260
    expect(res.saldo_a_pagar).toBe(260);
  });

  it('Rechaza devolución si el kilometraje final es menor al inicial', async () => {
    AlquileresRepository.buscarPorId.mockResolvedValue(alquilerBase);
    VehiculoRepository.findById.mockResolvedValue({ id: 3, estado: 'ALQUILADA' });

    await expect(
      registrarDevolucion(1, {
        kilometraje_final: 900,
        combustible_final: 100,
        requiere_mantenimiento: false,
        observaciones_devolucion: 'Km menor'
      })
    ).rejects.toThrow(/kilometraje final no puede ser menor/i);
  });
});