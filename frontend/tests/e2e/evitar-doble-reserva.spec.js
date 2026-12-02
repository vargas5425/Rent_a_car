import { test, expect } from '@playwright/test';

test.describe('E2E 02: Evitar doble reserva en intervalo solapado', () => {
  test('Impide que un segundo cliente reserve el vehículo 7 hoy en un horario que se solapa', async ({ browser }) => {
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    try {
      const hoy = new Date();
      const yyyy = hoy.getFullYear();
      const mm = String(hoy.getMonth() + 1).padStart(2, '0');
      const dd = String(hoy.getDate()).padStart(2, '0');
      const fechaHoy = `${yyyy}-${mm}-${dd}`;

      const vehiculoId = '7';
      const inicioIso = `${fechaHoy}T20:00`; // cambiar a una hora futura si ya pasó
      const finIso = `${fechaHoy}T21:00`; // cambiar a una hora futura si ya pasó
      const inicioSolapado = `${fechaHoy}T19:00`; // cambiar a una hora futura si ya pasó
      const finSolapado = `${fechaHoy}T22:00`; // cambiar a una hora futura si ya pasó

      // Cliente 1 inicia sesión y crea la reserva del vehículo 7 hoy de 20:00 a 21:00
      await page1.goto('/login');
      await page1.fill('input[type="email"]', 'alfredito512@gmail.com');
      await page1.fill('input[type="password"]', '123456');
      await page1.click('button[type="submit"]');
      await expect(page1).toHaveURL(/.*\/vehiculos/);

      await page1.goto(
        `/vehiculos/${vehiculoId}/reservar?inicio=${encodeURIComponent(inicioIso)}&fin=${encodeURIComponent(finIso)}`
      );
      const btnConfirmar1 = page1.getByRole('button', { name: 'Confirmar reserva' });
      await expect(btnConfirmar1).toBeVisible();
      await btnConfirmar1.click();

      const alerta1 = page1.locator('.alert-danger');
      if (await alerta1.isVisible()) {
        throw new Error(`Error al crear reserva inicial del Cliente 1: ${await alerta1.innerText()}`);
      }

      await expect(page1).toHaveURL(/.*\/reservas\/\d+/, { timeout: 10000 });

      // Cliente 2 intenta reservar el vehículo 7 hoy de 19:00 a 22:00 (solapado)
      await page2.goto('/login');
      await page2.fill('input[type="email"]', 'dash@gmail.com');
      await page2.fill('input[type="password"]', '123456');
      await page2.click('button[type="submit"]');
      await expect(page2).toHaveURL(/.*\/vehiculos/);

      await page2.goto(
        `/vehiculos/${vehiculoId}/reservar?inicio=${encodeURIComponent(inicioSolapado)}&fin=${encodeURIComponent(finSolapado)}`
      );
      const btnConfirmar2 = page2.getByRole('button', { name: 'Confirmar reserva' });
      await expect(btnConfirmar2).toBeVisible();
      await btnConfirmar2.click();

      // Debe permanecer en el formulario de reserva y mostrar mensaje de error / solapamiento
      await expect(page2).toHaveURL(new RegExp(`/vehiculos/${vehiculoId}/reservar`));
      await expect(page2.locator('.alert-danger')).toBeVisible({ timeout: 10000 });
    } finally {
      await context1.close();
      await context2.close();
    }
  });
});