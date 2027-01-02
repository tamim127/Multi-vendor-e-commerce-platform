import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'Valid@Password123';

export const uniqueEmail = (who: string): string =>
  `e2e.${who}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.test`;

export async function register(page: Page, email: string, firstName = 'Eve'): Promise<void> {
  await page.goto('/register');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Tester');
  await page.locator('main input[type="email"]').fill(email);
  await page.getByLabel(/^Password/).first().fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).first().fill(PASSWORD);
  await page.getByRole('checkbox', { name: /Terms of Service/i }).check();
  await page.getByRole('button', { name: /Sign Up/i }).click();
  await expect(page).toHaveURL(/\/account/);
}

export async function login(page: Page, email: string, password: string = PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.locator('main input[type="email"]').fill(email);
  await page.getByLabel(/^Password/).first().fill(password);
  await page.getByRole('button', { name: /^Sign In$/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Collects uncaught exceptions and console errors for the lifetime of a page. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}
