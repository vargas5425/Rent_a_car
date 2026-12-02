import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calcularPrecio, generarSnapshotTarifa } from './TarifaService.js';

const mockTarifaRepo = {
  buscarPorVehiculo: vi.fn(),
  buscarPorCategoria: vi.fn()
};

describe('Tarifas por SEMANA y MES y Snapshot histórico', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Calcula el precio por SEMANA (168h) redondeando fracciones hacia arriba', () => {
    expect(calcularPrecio(168, 'SEMANA', 1200)).toBe(1200);
    expect(calcularPrecio(169, 'SEMANA', 1200)).toBe(2400);
  });

  it('Calcula el precio por MES (720h) redondeando fracciones hacia arriba', () => {
    expect(calcularPrecio(720, 'MES', 3500)).toBe(3500);
    expect(calcularPrecio(721, 'MES', 3500)).toBe(7000);
  });

  it('Rechaza duración o precio base cero o negativos y modalidades inválidas', () => {
    expect(() => calcularPrecio(0, 'DIA', 100)).toThrow();
    expect(() => calcularPrecio(24, 'DIA', 0)).toThrow();
    expect(() => calcularPrecio(24, 'ANUAL', 100)).toThrow();
  });

  it('Genera un snapshot con la tarifa vigente y no cambia si luego se modifica el repo', async () => {
    mockTarifaRepo.buscarPorVehiculo.mockResolvedValue([
      { id: 10, modalidad: 'MES', precio: 3000 }
    ]);

    const vehiculo = { id: 1, categoria_id: 2 };
    const snapshot = await generarSnapshotTarifa(vehiculo, 720, 'MES', mockTarifaRepo);

    expect(snapshot).toEqual({
      tarifa_id: 10,
      modalidad_aplicada: 'MES',
      precio_unitario_al_momento: 3000,
      duracion_cobrada: 720,
      precio_total_calculado: 3000
    });

    // Simula un cambio posterior de tarifa en BD
    mockTarifaRepo.buscarPorVehiculo.mockResolvedValue([
      { id: 10, modalidad: 'MES', precio: 5000 }
    ]);

    expect(snapshot.precio_unitario_al_momento).toBe(3000);
    expect(snapshot.precio_total_calculado).toBe(3000);
  });
});