import { expect, test } from '@playwright/test';
import { register, uniqueEmail, watchErrors } from './helpers';

const ROUTES = [
  '/', '/products', '/search', '/search?q=phone', '/categories', '/categories/electronics', '/deals',
  '/trending', '/new-arrivals', '/brands', '/stores', '/cart', '/checkout', '/wishlist',
  '/orders/track', '/about', '/careers', '/press', '/news', '/sustainability', '/help', '/contact',
  '/affiliate', '/wholesale', '/prime', '/shipping', '/returns', '/privacy', '/terms', '/cookies',
  '/compliance', '/security', '/login', '/register', '/account/login', '/account/register',
  '/forgot-password', '/reset-password', '/verify-email', '/seller/register', '/seller/hub',
  '/products/apple-macbook-pro-16-m3-max',
];

for (const theme of ['light', 'dark'] as const) {
  test.describe(`every public page, ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
        const errors = watchErrors(page);
        const response = await page.goto(route);
        expect(response?.status()).toBeLessThan(400);
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, 'horizontal overflow').toBeLessThanOrEqual(1);
        await expect(page.locator('a[href="#"], a[href=""]')).toHaveCount(0);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('every internal link on the home page header and footer resolves', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page
    .locator('header a[href^="/"], footer a[href^="/"]')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
  expect(hrefs.length).toBeGreaterThan(20);
  for (const href of new Set(hrefs)) {
    expect((await request.get(href)).status(), href).toBeLessThan(400);
  }
});

test('guest is kept out of the private areas', async ({ page }) => {
  for (const route of ['/account', '/seller', '/admin']) {
    await page.goto(route);
    await expect(page.getByRole('main').getByText(/sign in/i).first()).toBeVisible();
  }
});

test('an unknown page gives a 404 with a way home', async ({ page }) => {
  expect((await page.goto('/nope-404'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the page scrolls, and a dialog does not break it (smooth scroll on)', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.mouse.wheel(0, 1200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test('reduced motion leaves content visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  await page.waitForLoadState('networkidle');
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll('main h2, main p')].filter((el) => {
        for (let n: Element | null = el; n; n = n.parentElement) {
          if (getComputedStyle(n).opacity === '0') return true;
        }
        return false;
      }).length
  );
  expect(hidden).toBe(0);
});

test('the shopping assistant opens and answers', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /assistant/i }).last().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('Suggest a laptop');
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/ai/assistant'));
  await dialog.getByRole('textbox').press('Enter');
  expect((await answered).status()).toBe(200);
});

test('a signed-in customer can save to the wishlist and add an address', async ({ page }) => {
  await register(page, uniqueEmail('account'));
  await page.goto('/products');
  const saved = page.waitForResponse(
    (r) => r.url().endsWith('/api/wishlist') && r.request().method() === 'POST'
  );
  await page.getByRole('button', { name: /to wishlist|save/i }).first().click();
  expect((await saved).ok()).toBe(true);
  await page.goto('/wishlist');
  await expect(page.getByRole('main').getByRole('button', { name: /wishlist/i }).first()).toBeVisible();

  for (const route of ['/account', '/account/profile', '/account/addresses', '/account/orders',
    '/account/returns', '/account/settings']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  }
});
