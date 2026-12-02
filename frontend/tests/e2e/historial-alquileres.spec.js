import { test, expect } from '@playwright/test';

test.describe('E2E 07: Consulta de historial de alquileres', () => {
  test('Personal consulta el historial de alquileres y abre el detalle de un registro', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@rentacar.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto('/dashboard/alquileres-historial');
    await expect(page.getByRole('heading', { name: 'Historial de alquileres' })).toBeVisible();

    const botonDetalles = page.getByRole('button', { name: 'Detalles' }).first();
    if (await botonDetalles.isVisible()) {
      await botonDetalles.click();
      await expect(page.locator('.modal')).toBeVisible();
    }
  });
});