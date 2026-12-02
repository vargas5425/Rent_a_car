import { test, expect } from '@playwright/test';

test.describe('E2E 05: Devolución de vehículo y cargos', () => {
  test('Empleado registra devolución con cargo manual y visualiza el resumen', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'juan@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto('/dashboard/alquileres-activos');
    const botonDevolucion = page.getByRole('button', { name: 'Devolución' }).first();

    if (await botonDevolucion.isVisible()) {
      await botonDevolucion.click();
      await expect(page).toHaveURL(/.*\/dashboard\/alquileres\/\d+\/devolucion/);

      const kmInicialTexto = await page.getByText(/Kilometraje inicial:/i).innerText();
      const kmMatch = kmInicialTexto.match(/(\d+)/);
      const kmFinal = kmMatch ? String(Number(kmMatch[1]) + 50) : '15050';

      await page.fill('input[name="kilometraje_final"]', kmFinal);
      await page.fill('input[name="combustible_final"]', '90');
      await page.fill('textarea[name="observaciones_devolucion"]', 'Devolución registrada en prueba E2E');

      // Cargo manual opcional
      await page.fill('input[placeholder*="Rayón"]', 'Limpieza interior');
      await page.fill('input[placeholder="0.00"]', '50');
      await page.getByRole('button', { name: 'Agregar' }).click();

      await page.getByRole('button', { name: 'Confirmar devolución y calcular total' }).click();
      await expect(page.getByText(/Resumen de devolución/i)).toBeVisible();
    } else {
      test.skip(true, 'No hay alquileres activos para devolver en este momento.');
    }
  });
});