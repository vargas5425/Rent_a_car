import { test, expect } from '@playwright/test';

test.describe('E2E 03: Cancelación de reserva y liberación del intervalo', () => {
  test('Cliente crea una reserva, la cancela y verifica que pase a CANCELADA', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alfredito512@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/vehiculos/);

    const fecha = new Date();
    //fecha.setDate(fecha.getDate() + 2);
    const yyyy = fecha.getFullYear();
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');

    const inicio = `${yyyy}-${mm}-${dd}T14:00`; // cambiar hora
    const fin = `${yyyy}-${mm}-${dd}T14:05`; // cambiar hora

    const linkReservar = page.locator('a[href^="/vehiculos/"][href$="/reservar"]').first();
    const href = await linkReservar.getAttribute('href');
    const vehiculoId = href?.match(/\/vehiculos\/(\d+)\/reservar/)?.[1];

    await page.goto(`/vehiculos/${vehiculoId}/reservar?inicio=${encodeURIComponent(inicio)}&fin=${encodeURIComponent(fin)}`);
    await page.getByRole('button', { name: 'Confirmar reserva' }).click();
    await expect(page).toHaveURL(/.*\/reservas\/\d+/);

    await page.goto('/mis-reservas');
    const primeraFila = page.locator('table tbody tr').first();

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });

    await primeraFila.getByRole('button', { name: 'Cancelar' }).click();
    await expect(primeraFila).toContainText(/CANCELADA/i);
  });
});