import crypto from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import { login, PASSWORD, register, uniqueEmail, watchErrors } from './helpers';

/**
 * One journey across all four roles, against a real database. Steps depend on each other.
 */
test.describe.configure({ mode: 'serial' });

const run = `${Date.now()}`.slice(-8);
const COUPON = `E2E${run}`;
const STORE = `E2E Store ${run}`;
const PRODUCT = `E2E Lantern ${run}`;
const buyerEmail = uniqueEmail('buyer');
const sellerEmail = uniqueEmail('seller');

let admin: Page;
let buyer: Page;
let seller: Page;
let orderId = '';
let errors: string[][] = [];

async function newPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext(test.info().project.use);
  const page = await context.newPage();
  errors.push(watchErrors(page));
  return page;
}

/** Confirms the open dialog with its primary button. */
async function confirm(page: Page, button: RegExp): Promise<void> {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: button }).click();
  await expect(dialog).toBeHidden();
}

test.beforeAll(async ({ browser }) => {
  errors = [];
  admin = await newPage(browser);
  buyer = await newPage(browser);
  seller = await newPage(browser);
});

test.afterAll(async () => {
  await Promise.all([admin, buyer, seller].map((p) => p?.context().close()));
});

test('admin signs in and creates a coupon', async () => {
  await login(admin, process.env['E2E_ADMIN_EMAIL']!, process.env['E2E_ADMIN_PASSWORD']!);
  await admin.goto('/admin/coupons');
  await admin.getByRole('button', { name: 'New coupon' }).click();
  const dialog = admin.getByRole('dialog');
  await dialog.getByLabel('Code').fill(COUPON);
  await dialog.getByLabel('Percent off').fill('10');
  await dialog.getByRole('button', { name: /create|save/i }).click();
  await expect(dialog).toBeHidden();
  await expect(admin.getByText(COUPON).first()).toBeVisible();
});

test('a customer registers and applies to sell', async () => {
  await register(seller, sellerEmail, 'Sam');
  await seller.goto('/seller/register');
  await seller.getByLabel('Store name').fill(STORE);
  await seller.getByLabel('What do you sell?').fill('Hand made lanterns for testing the marketplace.');
  await seller.getByRole('checkbox', { name: /marketplace terms/i }).check();
  await seller.getByRole('button', { name: 'Send application' }).click();
  await expect(seller.getByText(`${STORE} is pending review`)).toBeVisible();
});

test('admin approves the store', async () => {
  await admin.goto('/admin/sellers');
  await admin.getByRole('searchbox', { name: /Search sellers/i }).fill(STORE);
  await admin.getByRole('button', { name: 'Approve', exact: true }).first().click();
  await confirm(admin, /^Approve$/);
  await expect(admin.getByRole('button', { name: 'Suspend' }).first()).toBeVisible();
});

test('the seller lists a product and admin approves it', async () => {
  await seller.goto('/seller/products');
  await seller.getByRole('button', { name: /New listing|Add listing|Add product/i }).first().click();
  const dialog = seller.getByRole('dialog');
  await dialog.getByLabel('Product title').fill(PRODUCT);
  await dialog.getByLabel('Category').selectOption({ index: 1 });
  await dialog.getByLabel('Description').fill('A dependable lantern used by the end to end tests.');
  await dialog.getByLabel('SKU').fill(`E2E-${run}`);
  await dialog.getByLabel('Stock').fill('5');
  await dialog.getByLabel('Price (USD)').fill('40');
  await dialog.getByRole('button', { name: /create|save|publish|submit|add/i }).click();
  await expect(dialog).toBeHidden();
  await expect(seller.getByText(PRODUCT).first()).toBeVisible();

  await admin.goto('/admin/products');
  await admin.getByRole('searchbox', { name: /Search canonical/i }).fill(PRODUCT);
  const row = admin.getByRole('row').filter({ hasText: PRODUCT });
  await row.getByRole('button', { name: 'Approve', exact: true }).click();
  await confirm(admin, /^Approve$/);
  await expect(row.getByText(/^Approved$/)).toBeVisible();
});

test('a buyer registers, finds the product, uses the coupon, orders and pays', async () => {
  await register(buyer, buyerEmail, 'Bea');
  await buyer.goto(`/search?q=${encodeURIComponent(PRODUCT)}`);
  await expect(buyer.getByRole('heading', { level: 1 })).toContainText(PRODUCT);
  await buyer.getByRole('link', { name: PRODUCT }).first().click();
  await expect(buyer.getByRole('heading', { level: 1, name: PRODUCT })).toBeVisible();
  const added = buyer.waitForResponse(
    (r) => r.url().endsWith('/api/cart') && r.request().method() === 'POST'
  );
  await buyer.getByRole('button', { name: /Add to Cart/i }).first().click();
  expect((await added).ok()).toBe(true);

  await buyer.goto('/checkout');
  await buyer.locator('#contact-phone').fill('+1 555 987 6543');
  await buyer.locator('#shipping-address').fill('789 Test Way');
  await buyer.locator('#shipping-city').fill('Austin');
  await buyer.locator('#shipping-state').fill('TX');
  await buyer.locator('#shipping-postalCode').fill('78701');
  await buyer.getByPlaceholder(/coupon|code/i).first().fill(COUPON);
  await buyer.getByRole('button', { name: /^Apply/i }).first().click();
  await expect(buyer.getByText(COUPON).first()).toBeVisible();
  await buyer.getByRole('button', { name: /Place Order/i }).click();
  await buyer.getByRole('button', { name: 'Pay with test payment' }).click();
  await expect(buyer.getByText(/Test payment recorded/)).toBeVisible();

  const trackHref = await buyer.getByRole('link', { name: 'Track this order' }).getAttribute('href');
  orderId = new URL(trackHref!, 'http://x').searchParams.get('orderId')!;
  expect(orderId).toBeTruthy();
});

test('the order can be tracked without signing in', async ({ page }) => {
  await page.goto(`/orders/track?orderId=${orderId}`);
  await page.waitForLoadState('networkidle');
  await page.getByLabel(/email/i).first().fill(buyerEmail);
  await page.getByRole('button', { name: 'Track order' }).click();
  await expect(page.getByText(orderId).first()).toBeVisible();

  await page.getByLabel(/email/i).first().fill('someone.else@example.test');
  await page.getByRole('button', { name: 'Track order' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
});

test('the seller ships and delivers the package', async () => {
  await seller.goto('/seller/orders');
  await seller.getByRole('button', { name: 'Mark shipped' }).first().click();
  const dialog = seller.getByRole('dialog');
  await dialog.getByLabel('Carrier').fill('UPS');
  await dialog.getByLabel('Tracking number').fill(`1Z${run}`);
  await confirm(seller, /^Confirm$/);
  await seller.getByRole('button', { name: 'Mark delivered' }).first().click();
  await confirm(seller, /^Confirm$/);
  await expect(seller.getByText(/delivered/i).first()).toBeVisible();

  await seller.getByRole('link', { name: new RegExp(orderId.slice(0, 8), 'i') }).first().click();
  await expect(seller).toHaveURL(/\/seller\/orders\/.+/);
  await expect(seller.getByText('789 Test Way').first()).toBeVisible();
});

test('the buyer reviews the product and requests a return', async () => {
  await buyer.goto(`/search?q=${encodeURIComponent(PRODUCT)}`);
  await buyer.getByRole('link', { name: PRODUCT }).first().click();
  await buyer.getByRole('tab', { name: /reviews/i }).click();
  await buyer.getByLabel('Review title').fill('Works well');
  await buyer.getByLabel('Review', { exact: true }).fill('Bright enough and arrived on time.');
  await buyer.getByRole('button', { name: 'Submit review' }).click();
  await expect(buyer.getByText(/Works well|awaiting|moderation/i).first()).toBeVisible();

  await buyer.goto(`/account/orders/${orderId}`);
  await buyer.getByRole('button', { name: 'Request a return' }).click();
  const dialog = buyer.getByRole('dialog');
  await dialog.getByLabel(/reason/i).fill('The handle arrived bent.');
  const quantity = dialog.getByRole('spinbutton').first();
  if (await quantity.isVisible()) await quantity.fill('1');
  else {
    await dialog.getByRole('combobox').first().click();
    await buyer.getByRole('option', { name: '1' }).click();
  }
  await confirm(buyer, /Send request/);
  await buyer.goto('/account/returns');
  await expect(buyer.getByText(orderId).first()).toBeVisible();
});

test('admin handles the review, return and refund, and opens the order', async () => {
  await admin.goto('/admin/reviews');
  await expect(admin.getByRole('table')).toBeVisible();
  const approveReview = admin.getByRole('button', { name: 'Approve', exact: true });
  if (await approveReview.first().isVisible()) {
    await approveReview.first().click();
    await confirm(admin, /^Approve$/);
  }
  await admin.goto('/admin/returns');
  const row = admin.getByRole('row').filter({ hasText: orderId });
  await row.getByRole('button', { name: 'Approve', exact: true }).click();
  await confirm(admin, /^Approve$/);
  await row.getByRole('button', { name: 'Goods received' }).click();
  await confirm(admin, /^Goods received$/);

  await admin.goto('/admin/refunds');
  const refund = admin.getByRole('row').filter({ hasText: orderId });
  await refund.getByRole('button', { name: 'Approve', exact: true }).click();
  await confirm(admin, /^Approve$/);

  await admin.goto(`/admin/orders/${orderId}`);
  await expect(admin.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(admin.getByText('789 Test Way').first()).toBeVisible();
});

test('the buyer changes the password, then resets it and verifies the address', async () => {
  const changed = 'Changed@Password456';
  await buyer.goto('/account/settings');
  await buyer.getByLabel('Current password').first().fill(PASSWORD);
  await buyer.getByLabel(/^New password/).first().fill(changed);
  await buyer.getByLabel(/^Confirm new password/).first().fill(changed);
  await buyer.getByRole('button', { name: 'Update password' }).click();
  await expect(buyer.getByText(/password (updated|changed)/i).first()).toBeVisible();

  // No email provider in tests, so plant tokens whose value we know.
  const token = crypto.randomBytes(24).toString('hex');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const db = new pg.Client({ connectionString: process.env['DATABASE_URL'] });
  await db.connect();
  await db.query(
    `UPDATE customers SET password_reset_token_hash = $1, password_reset_expires_at = NOW() + interval '1 hour',
       email_verification_token_hash = $1, email_verification_expires_at = NOW() + interval '1 hour'
     WHERE email = $2`,
    [hash, buyerEmail]
  );
  await db.end();

  await buyer.context().clearCookies();
  await buyer.goto('/forgot-password');
  await buyer.waitForLoadState('networkidle');
  await buyer.getByRole('main').getByLabel('Email address').fill(uniqueEmail('nobody'));
  await buyer.getByRole('button', { name: 'Send reset instructions' }).click();
  await expect(buyer.getByRole('link', { name: 'I have a reset code' })).toBeVisible();

  const reset = 'Reset@Password789';
  await buyer.goto(`/verify-email?token=${token}`);
  await buyer.waitForLoadState('networkidle');
  await buyer.getByRole('button', { name: 'Verify email' }).click();
  await expect(buyer.getByText('Your email address is verified.')).toBeVisible();

  await buyer.goto(`/reset-password?token=${token}`);
  await buyer.waitForLoadState('networkidle');
  await buyer.getByLabel(/^New password/).first().fill(reset);
  await buyer.getByLabel(/^Confirm new password/).first().fill(reset);
  await buyer.getByRole('button', { name: 'Update password' }).click();
  await expect(buyer.getByText(/Password updated/)).toBeVisible();
  await login(buyer, buyerEmail, reset);
});

test('contact, affiliate and newsletter forms are accepted', async ({ page }) => {
  await page.goto('/contact');
  await page.waitForLoadState('networkidle');
  await page.locator('main [name="name"]').fill('Eve Tester');
  await page.locator('main [name="email"]').fill(uniqueEmail('contact'));
  await page.locator('main [name="subject"]').fill('Delivery question');
  await page.locator('main [name="message"]').fill('When will my lantern arrive, please?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('status').first()).toBeVisible();

  await page.goto('/affiliate');
  await page.waitForLoadState('networkidle');
  await page.locator('main [name="name"]').fill('Eve Tester');
  await page.locator('main [name="email"]').fill(uniqueEmail('affiliate'));
  await page.locator('main [name="audience"]').fill('A newsletter about camping equipment.');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByRole('status').first()).toBeVisible();

  const footer = page.getByRole('contentinfo');
  await footer.getByRole('textbox').fill(uniqueEmail('news'));
  const subscribed = page.waitForResponse((r) => r.url().endsWith('/api/newsletter'));
  await footer.getByRole('textbox').press('Enter');
  expect((await subscribed).status()).toBe(200);
});

test('no step produced a browser error', async () => {
  // Expected refusals (wrong tracking email) are reported by the browser as console errors.
  const unexpected = errors.flat().filter((e) => !/status of (400|401|404)/.test(e));
  expect(unexpected).toEqual([]);
});
