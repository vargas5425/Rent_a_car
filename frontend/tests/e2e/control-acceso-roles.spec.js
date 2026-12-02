import { test, expect } from '@playwright/test';

test.describe('E2E 08: Control de acceso por rol', () => {
  test('Cliente no puede acceder a rutas de empleados o administradores', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alfredito512@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/vehiculos/);

    const rutasRestringidas = [
      '/dashboard',
      '/dashboard/reservas',
      '/dashboard/alquileres-pendientes',
      '/dashboard/alquileres-activos',
      '/dashboard/alquileres-historial',
      '/admin/tarifas',
      '/admin/usuarios'
    ];

    for (const ruta of rutasRestringidas) {
      await page.goto(ruta);
      await expect(page).not.toHaveURL(new RegExp(`${ruta}$`));
    }
  });

  test('Empleado no puede acceder a rutas exclusivas de Administrador', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'juan@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto('/admin/tarifas');
    await expect(page).not.toHaveURL(/.*\/admin\/tarifas$/);

    await page.goto('/admin/usuarios');
    await expect(page).not.toHaveURL(/.*\/admin\/usuarios$/);
  });
});