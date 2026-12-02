import { test, expect } from '@playwright/test';

test.describe('E2E 01: Buscar disponibilidad y crear reserva', () => {
  test('Cliente busca disponibilidad por fecha/hora, crea reserva y la ve en Mis reservas', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alfredito512@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/vehiculos/);

    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    const fechaStr = `${yyyy}-${mm}-${dd}`;

    const dateInputs = page.locator('input[type="date"]');
    const timeInputs = page.locator('input[type="time"]');

    await dateInputs.nth(0).fill(fechaStr);
    await timeInputs.nth(0).fill('14:25'); // cambiar a una hora futura si ya pasó
    await dateInputs.nth(1).fill(fechaStr);
    await timeInputs.nth(1).fill('14:30'); // cambiar a una hora futura si ya pasó

    await page.getByRole('button', { name: 'Buscar' }).click();

    const vehiculoId = '2';
    const tarjetaVehiculo = page.locator('.card').filter({
      has: page.locator(`a[href="/vehiculos/${vehiculoId}/reservar"]`),
    });

    await expect(tarjetaVehiculo).toBeVisible();
    await tarjetaVehiculo.locator(`a[href="/vehiculos/${vehiculoId}/reservar"]`).click();

    await expect(page).toHaveURL(new RegExp(`.*/vehiculos/${vehiculoId}/reservar`));
    await page.getByRole('button', { name: 'Confirmar reserva' }).click();

    await expect(page).toHaveURL(/.*\/reservas\/\d+/);
    await expect(page.getByText(/Reserva R-\d+/)).toBeVisible();

    await page.goto('/mis-reservas');
    await expect(page.getByRole('heading', { name: 'Mis reservas' })).toBeVisible();
    await expect(page.locator('table tbody tr').first()).toBeVisible();
  });
});