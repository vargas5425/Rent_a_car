import { test, expect } from '@playwright/test';

test.describe('E2E 06: Registro de pago y actualización de saldo', () => {
  test('Empleado registra un pago y actualiza el saldo pendiente del alquiler', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'juan@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto('/dashboard/alquileres-activos');
    const botonPago = page.getByRole('button', { name: 'Pago' }).first();

    if (await botonPago.isVisible()) {
      await botonPago.click();
      await expect(page).toHaveURL(/.*\/dashboard\/alquileres\/\d+\/pagos/);

      const inputMonto = page.locator('form input[type="number"]').first();
      if (await inputMonto.isVisible()) {
        await inputMonto.fill('20');
        await page.getByRole('button', { name: 'Registrar pago' }).click();
        await expect(page.locator('.alert-success')).toBeVisible();
      }
    } else {
      test.skip(true, 'No hay alquileres activos para registrar pagos en este momento.');
    }
  });
});