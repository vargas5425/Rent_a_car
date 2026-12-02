import { test, expect } from '@playwright/test';

test.describe('E2E: Módulo de Vehículos', () => {
  // Test 1: Cliente consulta vehículos
  test('Cliente puede ver la lista de vehículos', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alfredito512@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/vehiculos');
    await expect(page.getByText('Nuestra Flota')).toBeVisible();

    const tarjetas = page.locator('.card');
    await expect(tarjetas.first()).toBeVisible();
  });

  // Test 2: Admin gestiona vehículos
  test('Admin puede ver la tabla de gestión de vehículos', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@rentacar.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).not.toHaveURL('/login');

    await page.goto('/dashboard/admin/vehiculos');
    await expect(page.getByText('Cargando vehículos...')).toBeHidden({ timeout: 10000 });

    await expect(page.getByRole('heading', { name: 'Gestión de Vehículos' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nuevo Vehículo' })).toBeVisible();
  });

  // Test 3: Cliente NO puede gestionar vehículos
  test('Cliente no puede acceder a la gestión de vehículos', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alfredito512@gmail.com');
    await page.fill('input[type="password"]', '123456');
    await page.click('button[type="submit"]');
    await expect(page).not.toHaveURL('/login');

    await page.goto('/dashboard/admin/vehiculos');
    await expect(page).not.toHaveURL('/dashboard/admin/vehiculos');
  });
});