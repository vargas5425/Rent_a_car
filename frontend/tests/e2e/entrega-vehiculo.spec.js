import { test, expect } from '@playwright/test';

test.describe('E2E 04: Entrega del vehículo', () => {
  test('Empleado registra entrega en alquiler pendiente y el vehículo pasa a alquiler activo', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'juan@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto('/dashboard/alquileres-pendientes');
    const botonRegistrar = page.getByRole('button', { name: 'Registrar entrega' }).first();

    if (await botonRegistrar.isVisible()) {
      await botonRegistrar.click();

      await page.fill('#kilometrajeInicial', '15000');
      await page.fill('#combustibleInicial', '100');
      await page.fill('#depositoGarantia', '500');
      await page.fill('#observacionesEntrega', 'Vehículo entregado en buen estado para prueba E2E');

      await page.getByRole('button', { name: 'Registrar entrega' }).click();
      await expect(page.locator('.alert-success')).toBeVisible();

      await page.goto('/dashboard/alquileres-activos');
      await expect(page.locator('table tbody tr').first()).toBeVisible();
    } else {
      test.skip(true, 'No hay alquileres pendientes para entregar en este momento.');
    }
  });
});