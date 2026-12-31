import { createRequire } from 'node:module';
import { readFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const base = (process.env.E2E_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const remoteHost = new URL(base).hostname;
const resolveIp = process.env.E2E_RESOLVE_IP;
const defaultTimeout = process.env.E2E_TIMEOUT ? Number(process.env.E2E_TIMEOUT) : 15000;
const launchArgs =
  resolveIp && remoteHost !== 'localhost' && remoteHost !== '127.0.0.1'
    ? [`--host-resolver-rules=MAP ${remoteHost} ${resolveIp}`]
    : [];
const emailLogPath = path.join(process.cwd(), '.dev-emails.log');
const results = [];
let emailOffset = 0;
try {
  emailOffset = (await readFile(emailLogPath, 'utf8')).length;
} catch {
  emailOffset = 0;
}
async function newEmails() {
  try {
    const content = await readFile(emailLogPath, 'utf8');
    const fresh = content.slice(emailOffset);
    emailOffset = content.length;
    return fresh;
  } catch {
    return '';
  }
}
const pngBuffer = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

function check(name, condition, extra = '') {
  results.push({ name, ok: Boolean(condition) });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`);
}

function section(name) {
  console.log(`\n--- ${name} ---`);
}

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: launchArgs });
let paidOrder = null;
console.log(`Base URL: ${base}${launchArgs.length ? ` (resolved to ${resolveIp})` : ''}`);

await prisma.product.deleteMany({ where: { title: 'Produit E2E' } });
await prisma.order.deleteMany({ where: { email: 'e2e@example.com' } });
await prisma.user.deleteMany({ where: { email: { in: ['e2e-client@example.com', 'e2e-artisan@example.com'] } } });
await prisma.product.update({ where: { slug: 'tapis-berbere' }, data: { stock: 10 } });

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(defaultTimeout);

  section('Home FR + sticky header');
  await page.goto(`${base}/fr`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle');
  const health = await page.evaluate(async (url) => {
    const response = await fetch(url);
    return { status: response.status, body: await response.json().catch(() => ({})) };
  }, `${base}/api/health`);
  check('health endpoint ok', health.status === 200 && health.body.ok === true, `status=${health.status}`);
  check('home renders h1', await page.locator('h1').first().isVisible());
  const stickyCount = await page.locator('.sticky.top-0').count();
  check('sticky nav element exists', stickyCount === 1, `count=${stickyCount}`);
  await page.evaluate(() => window.scrollTo(0, 1200));
  await page.waitForTimeout(400);
  const stickyTop = await page.evaluate(() => {
    const el = document.querySelector('.sticky.top-0');
    return el ? Math.round(el.getBoundingClientRect().top) : null;
  });
  check('header stays at viewport top after scroll', stickyTop !== null && Math.abs(stickyTop) <= 1, `top=${stickyTop}`);
  await page.evaluate(() => window.scrollTo(0, 0));

  section('Mobile menu');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/fr`, { waitUntil: 'domcontentloaded' });
  await page.locator('button[aria-expanded]').click();
  const mobileShop = page.locator('a[href="/fr/boutique"]').last();
  await mobileShop.waitFor();
  check('mobile menu opens', await mobileShop.isVisible());
  await mobileShop.click();
  await page.waitForURL('**/fr/boutique');
  check('mobile navigation works', page.url().includes('/fr/boutique'), page.url());
  await page.setViewportSize({ width: 1280, height: 800 });

  section('Arabic RTL');
  await page.goto(`${base}/ar`, { waitUntil: 'domcontentloaded' });
  const attrs = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir
  }));
  check('html lang=ar dir=rtl', attrs.lang === 'ar' && attrs.dir === 'rtl', JSON.stringify(attrs));
  const arContent = await page.content();
  check('arabic plural copy renders', arContent.includes('منتجات'));

  await page.goto(`${base}/ar/produit/tapis-berbere`, { waitUntil: 'domcontentloaded' });
  check(
    'arabic product page renders add-to-cart',
    await page.getByRole('button', { name: 'أضف إلى السلة' }).isVisible()
  );

  section('English locale');
  await page.goto(`${base}/en`, { waitUntil: 'domcontentloaded' });
  const enAttrs = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir
  }));
  check('html lang=en dir=ltr', enAttrs.lang === 'en' && enAttrs.dir === 'ltr', JSON.stringify(enAttrs));
  await page.goto(`${base}/en/boutique`, { waitUntil: 'domcontentloaded' });
  check('english shop renders', (await page.locator('h1').first().innerText()).length > 0);

  section('Cart -> checkout -> demo payment');
  await page.goto(`${base}/fr/produit/tapis-berbere`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle');
  const productTitle = (await page.locator('h1').first().innerText()).trim();
  const addButton = page.getByRole('button', { name: 'Ajouter au panier' });
  await addButton.waitFor();
  // En mode dev, l'hydratation React peut arriver apres l'affichage du bouton :
  // on re-essaie le clic jusqu'a ce que le panier (localStorage) soit mis a jour.
  for (let attempt = 0; attempt < 10; attempt++) {
    await addButton.click();
    try {
      await page.waitForFunction(
        () => {
          const raw = window.localStorage.getItem('souk-atlas-cart');
          return Boolean(raw && raw !== '[]' && raw.includes('"qty"'));
        },
        null,
        { timeout: 1500 }
      );
      break;
    } catch {
      // bouton pas encore hydrate, on retente
    }
  }

  await page.goto(`${base}/fr/panier`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: 'Passer commande' }).waitFor({ timeout: 60000 });
  const cartContent = await page.content();
  check('cart shows added product', cartContent.includes(productTitle.split(' ').slice(0, 2).join(' ')), productTitle);

  await page.getByRole('link', { name: 'Passer commande' }).click();
  await page.waitForURL('**/fr/commande');
  await page.locator('#email').waitFor();
  await page.waitForLoadState('networkidle');
  await page.locator('#email').fill('e2e@example.com');
  await page.locator('#fullName').fill('Test E2E');
  await page.locator('#phone').fill('+212600112233');
  await page.locator('#address').fill('12 rue des Tests');
  await page.locator('#city').fill('Casablanca');
  await page.locator('#country').selectOption('FR');
  const payButton = page.getByRole('button', { name: /^Payer / });
  await payButton.waitFor();
  await payButton.click();
  await page.waitForURL('**/fr/commande/demo/**');
  check('order created and demo payment page reached', /\/fr\/commande\/demo\//.test(page.url()), page.url());

  const demoPay = page.getByRole('button', { name: /Simuler le paiement/ });
  await demoPay.waitFor();
  await demoPay.click();
  await page.waitForURL('**/fr/commande/merci**');
  check('redirected to thank-you page', page.url().includes('/fr/commande/merci'), page.url());

  const orderId = new URL(page.url()).searchParams.get('order');
  paidOrder = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, totalCents: true, shippingCents: true, email: true }
  });
  check('order marked PAID in database', paidOrder?.status === 'PAID', paidOrder ? `status=${paidOrder.status} total=${paidOrder.totalCents}` : 'order not found');
  check('order has no shipping fee', paidOrder?.shippingCents === 0);
  const merciContent = await page.content();
  check('thank-you page shows paid status', merciContent.includes('Payée'));
  check(
    'thank-you page shows VAT breakdown',
    merciContent.includes('Total HT') && merciContent.includes('TVA 20 %') && merciContent.includes('Total TTC')
  );

  const confirmMail = await newEmails();
  check(
    'order confirmation email logged',
    confirmMail.includes('e2e@example.com') && confirmMail.includes('confirmée'),
    confirmMail.split('\n')[1] ?? ''
  );

  const invoiceLink = page.getByRole('link', { name: 'Télécharger la facture' }).first();
  const invoiceHref = await invoiceLink.getAttribute('href');
  check('invoice link visible on thank-you page', Boolean(invoiceHref), invoiceHref ?? '');
  const invoiceResponse = await page.evaluate(async (url) => {
    const response = await fetch(url);
    const buffer = new Uint8Array(await response.arrayBuffer());
    return {
      status: response.status,
      type: response.headers.get('content-type'),
      head: String.fromCharCode(...buffer.slice(0, 4)),
      size: buffer.length
    };
  }, `${base}${invoiceHref}`);
  check(
    'invoice PDF downloads',
    invoiceResponse.status === 200 &&
      invoiceResponse.type === 'application/pdf' &&
      invoiceResponse.head === '%PDF' &&
      invoiceResponse.size > 500,
    `status=${invoiceResponse.status} bytes=${invoiceResponse.size}`
  );

  section('Order tracking');
  await page.goto(`${base}/fr/commande/suivi`, { waitUntil: 'domcontentloaded' });
  await page.locator('#orderNumber').fill(orderId.slice(-8));
  await page.locator('#email').fill('e2e@example.com');
  await page.getByRole('button', { name: 'Suivre la commande' }).click();
  await page.getByText(orderId.slice(-8).toUpperCase()).first().waitFor();
  const trackingContent = await page.content();
  check(
    'tracking finds paid order',
    trackingContent.includes('Payée') && trackingContent.includes(orderId.slice(-8).toUpperCase())
  );

  section('Artisan login + product creation');
  const artisanContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const artisanPage = await artisanContext.newPage();
  artisanPage.setDefaultTimeout(defaultTimeout);
  await artisanPage.goto(`${base}/fr/connexion`, { waitUntil: 'domcontentloaded' });
  await artisanPage.locator('#email').fill('fatima@dardune.com');
  await artisanPage.locator('#password').fill('Artisan123!');
  await Promise.all([
    artisanPage.waitForURL('**/fr/tableau-de-bord'),
    artisanPage.getByRole('button', { name: 'Se connecter' }).click()
  ]);
  check('artisan login redirects to dashboard', artisanPage.url().includes('/fr/tableau-de-bord'), artisanPage.url());

  await artisanPage.goto(`${base}/fr/tableau-de-bord/produits/nouveau`, { waitUntil: 'domcontentloaded' });
  // Le formulaire produit est un composant client (upload puis server action) :
  // attendre l'hydratation avant de cliquer, sinon le navigateur soumet en GET.
  await artisanPage.waitForLoadState('networkidle');
  await artisanPage.locator('#title').fill('Produit E2E');
  await artisanPage.locator('#titleEn').fill('E2E Product');
  const categoryValue = await artisanPage.locator('#categoryId option').nth(1).getAttribute('value');
  await artisanPage.locator('#categoryId').selectOption(categoryValue);
  await artisanPage.locator('#description').fill('Description de test E2E.');
  await artisanPage.locator('#city').selectOption('Marrakech');
  await artisanPage.locator('#price').fill('100');
  await artisanPage.locator('#stock').fill('5');
  await artisanPage.locator('#images').setInputFiles({
    name: 'e2e.png',
    mimeType: 'image/png',
    buffer: pngBuffer
  });
  await Promise.all([
    artisanPage.waitForURL('**/tableau-de-bord/produits?ok=created'),
    artisanPage.getByRole('button', { name: 'Enregistrer la création' }).click()
  ]);
  check('artisan created product', artisanPage.url().includes('ok=created'), artisanPage.url());
  const created = await prisma.product.findFirst({
    where: { title: 'Produit E2E' },
    select: {
      id: true,
      slug: true,
      priceCents: true,
      images: { select: { url: true } },
      artisan: { select: { email: true } }
    }
  });
  check(
    'product stored at artisan net price',
    created?.priceCents === 10000 && created?.artisan.email === 'fatima@dardune.com',
    created ? `priceCents=${created.priceCents}` : 'not found'
  );
  check(
    'uploaded image saved (local /uploads or Netlify Blob /api/uploads)',
    created?.images.some(
      (image) => image.url.startsWith('/uploads/') || image.url.startsWith('/api/uploads/')
    ),
    created?.images[0]?.url
  );
  await artisanPage.goto(`${base}/fr/produit/${created?.slug}`, { waitUntil: 'domcontentloaded' });
  const publicPage = await artisanPage.content();
  check('public page applies 50% margin', /150\s*€/.test(publicPage), created?.slug);
  check(
    'uploaded image served on public page',
    created?.images[0] ? publicPage.includes(created.images[0].url) : false
  );
  const listContent = await artisanPage.content();
  check('product visible in artisan list', listContent.includes('Produit E2E'));
  await artisanContext.close();

  section('Customer registration (no email verification)');
  const customerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const customerPage = await customerContext.newPage();
  customerPage.setDefaultTimeout(defaultTimeout);
  await customerPage.goto(`${base}/fr/inscription`, { waitUntil: 'domcontentloaded' });
  await customerPage.waitForLoadState('networkidle');
  await customerPage.locator('#name').fill('Client E2E');
  await customerPage.locator('#email').fill('e2e-client@example.com');
  await customerPage.locator('#password').fill('ClientE2E123!');
  await Promise.all([
    customerPage.waitForURL('**/fr'),
    customerPage.getByRole('button', { name: 'Créer mon compte' }).click()
  ]);
  check(
    'customer registration redirects straight to home',
    customerPage.url().endsWith('/fr'),
    customerPage.url()
  );
  const customer = await prisma.user.findUnique({ where: { email: 'e2e-client@example.com' } });
  check(
    'customer account stored as verified immediately',
    customer?.role === 'CUSTOMER' && customer?.name === 'Client E2E' && customer?.emailVerified === true
  );

  await customerPage.goto(`${base}/fr/connexion`, { waitUntil: 'domcontentloaded' });
  await customerPage.waitForLoadState('networkidle');
  await customerPage.locator('#email').fill('e2e-client@example.com');
  await customerPage.locator('#password').fill('ClientE2E123!');
  await Promise.all([
    customerPage.waitForURL('**/fr'),
    customerPage.getByRole('button', { name: 'Se connecter' }).click()
  ]);
  check('registered customer can log in', customerPage.url().endsWith('/fr'), customerPage.url());
  await customerContext.close();

  section('Artisan registration + shop settings');
  const newArtisanContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const newArtisanPage = await newArtisanContext.newPage();
  newArtisanPage.setDefaultTimeout(defaultTimeout);
  await newArtisanPage.goto(`${base}/fr/inscription?role=artisan`, { waitUntil: 'domcontentloaded' });
  await newArtisanPage.waitForLoadState('networkidle');
  await newArtisanPage.locator('#name').fill('Artisan E2E');
  await newArtisanPage.locator('#email').fill('e2e-artisan@example.com');
  await newArtisanPage.locator('#password').fill('ArtisanE2E123!');
  await newArtisanPage.locator('#storeName').fill('Atelier E2E');
  await newArtisanPage.locator('#city').selectOption('Fès');
  await newArtisanPage.locator('#phone').fill('+212611223344');
  await Promise.all([
    newArtisanPage.waitForURL('**/fr/tableau-de-bord'),
    newArtisanPage.getByRole('button', { name: 'Créer mon compte' }).click()
  ]);
  check(
    'artisan registration redirects straight to dashboard',
    newArtisanPage.url().includes('/fr/tableau-de-bord'),
    newArtisanPage.url()
  );
  const newArtisan = await prisma.user.findUnique({ where: { email: 'e2e-artisan@example.com' } });
  check(
    'artisan store created with unique slug',
    newArtisan?.role === 'ARTISAN' && newArtisan?.storeSlug === 'atelier-e2e' && newArtisan?.emailVerified === true,
    newArtisan?.storeSlug
  );

  await newArtisanPage.goto(`${base}/fr/connexion`, { waitUntil: 'domcontentloaded' });
  await newArtisanPage.waitForLoadState('networkidle');
  await newArtisanPage.locator('#email').fill('e2e-artisan@example.com');
  await newArtisanPage.locator('#password').fill('ArtisanE2E123!');
  await Promise.all([
    newArtisanPage.waitForURL('**/fr/tableau-de-bord'),
    newArtisanPage.getByRole('button', { name: 'Se connecter' }).click()
  ]);
  check('artisan can log in', newArtisanPage.url().includes('/fr/tableau-de-bord'));

  await newArtisanPage.goto(`${base}/fr/tableau-de-bord/boutique`, { waitUntil: 'domcontentloaded' });
  await newArtisanPage.waitForLoadState('networkidle');
  const storeForm = newArtisanPage.locator('form').filter({ has: newArtisanPage.locator('#storeDescription') });
  await storeForm.locator('#storeDescription').fill('Boutique de test E2E.');
  await storeForm.getByRole('button', { name: 'Enregistrer' }).click();
  await newArtisanPage.getByText('Boutique mise à jour.').waitFor();
  const updatedStore = await prisma.user.findUnique({ where: { email: 'e2e-artisan@example.com' } });
  check('artisan updates shop description', updatedStore?.storeDescription === 'Boutique de test E2E.');

  const passwordForm = newArtisanPage.locator('form').filter({ has: newArtisanPage.locator('#currentPassword') });
  await passwordForm.locator('#currentPassword').fill('ArtisanE2E123!');
  await passwordForm.locator('#newPassword').fill('ArtisanE2E456!');
  await passwordForm.getByRole('button', { name: 'Mettre à jour le mot de passe' }).click();
  await newArtisanPage.getByText('Mot de passe mis à jour.').waitFor();
  const updatedPassword = await prisma.user.findUnique({ where: { email: 'e2e-artisan@example.com' } });
  check(
    'password change hashes new password',
    updatedPassword ? await bcrypt.compare('ArtisanE2E456!', updatedPassword.passwordHash) : false
  );
  await newArtisanContext.close();

  section('Password reset + payments page');
  const resetContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const resetPage = await resetContext.newPage();
  resetPage.setDefaultTimeout(defaultTimeout);

  await resetPage.goto(`${base}/fr/mot-de-passe-oublie`, { waitUntil: 'domcontentloaded' });
  await resetPage.waitForLoadState('networkidle');
  await resetPage.locator('#email').fill('e2e-artisan@example.com');
  await resetPage.getByRole('button', { name: 'Envoyer le lien' }).click();
  await resetPage.getByText('Si un compte existe avec cet e-mail').waitFor();
  const resetMail = await newEmails();
  check(
    'password reset email logged',
    resetMail.includes('e2e-artisan@example.com') && resetMail.includes('réinitialiser'),
    resetMail.split('\n')[1] ?? ''
  );
  const resetLink = resetMail.match(/https?:\/\/\S+\/fr\/reinitialiser-mot-de-passe\?token=[a-f0-9]+/)?.[0];
  check('reset link present in email', Boolean(resetLink));
  const resetUrl = new URL(resetLink);
  await resetPage.goto(`${base}${resetUrl.pathname}${resetUrl.search}`, { waitUntil: 'domcontentloaded' });
  await resetPage.waitForLoadState('networkidle');
  await resetPage.locator('#password').fill('ArtisanE2E789!');
  await resetPage.locator('#confirm').fill('ArtisanE2E789!');
  await resetPage.getByRole('button', { name: 'Réinitialiser le mot de passe' }).click();
  await resetPage.getByText('Mot de passe réinitialisé').waitFor();
  const resetUser = await prisma.user.findUnique({ where: { email: 'e2e-artisan@example.com' } });
  check(
    'password reset updates hash and clears token',
    resetUser
      ? (await bcrypt.compare('ArtisanE2E789!', resetUser.passwordHash)) && resetUser.resetTokenHash === null
      : false
  );

  await resetPage.goto(`${base}/fr/connexion`, { waitUntil: 'domcontentloaded' });
  await resetPage.waitForLoadState('networkidle');
  await resetPage.locator('#email').fill('e2e-artisan@example.com');
  await resetPage.locator('#password').fill('ArtisanE2E789!');
  await Promise.all([
    resetPage.waitForURL('**/fr/tableau-de-bord'),
    resetPage.getByRole('button', { name: 'Se connecter' }).click()
  ]);
  check('login works with reset password', resetPage.url().includes('/fr/tableau-de-bord'), resetPage.url());

  await resetPage.goto(`${base}/fr/tableau-de-bord/paiements`, { waitUntil: 'domcontentloaded' });
  const paymentsContent = await resetPage.content();
  check(
    'payments page shows demo notice and empty payouts',
    paymentsContent.includes('mode démo') && paymentsContent.includes('Aucun reversement')
  );
  await resetContext.close();

  section('Admin login + order visibility');
  const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const adminPage = await adminContext.newPage();
  adminPage.setDefaultTimeout(defaultTimeout);
  await adminPage.goto(`${base}/fr/connexion`, { waitUntil: 'domcontentloaded' });
  await adminPage.waitForLoadState('networkidle');
  await adminPage.locator('#email').fill('admin@dardune.com');
  await adminPage.locator('#password').fill('Admin123!');
  await Promise.all([
    adminPage.waitForURL('**/fr/admin'),
    adminPage.getByRole('button', { name: 'Se connecter' }).click()
  ]);
  check('admin login redirects to admin', adminPage.url().includes('/fr/admin'), adminPage.url());
  const adminContent = await adminPage.content();
  check('admin sees new paid order', adminContent.includes('e2e@example.com'));

  const orderRow = adminPage.locator('tr').filter({ hasText: 'e2e@example.com' });
  await orderRow.locator('input[name="carrier"]').fill('DHL');
  await orderRow.locator('input[name="trackingNumber"]').fill('AM123456789');
  await orderRow.locator('input[name="trackingUrl"]').fill('https://example.com/suivi/AM123456789');
  await orderRow.locator('select[name="status"]').selectOption('SHIPPED');
  await Promise.all([
    adminPage.waitForURL('**/fr/admin?ok=order'),
    orderRow.getByRole('button', { name: 'Enregistrer' }).click()
  ]);
  const shippedOrder = paidOrder
    ? await prisma.order.findUnique({
        where: { id: paidOrder.id },
        select: { status: true, carrier: true, trackingNumber: true, trackingUrl: true, shippedAt: true }
      })
    : null;
  check('admin updates order status', shippedOrder?.status === 'SHIPPED', `status=${shippedOrder?.status}`);
  check(
    'admin stores carrier and tracking details',
    shippedOrder?.carrier === 'DHL' &&
      shippedOrder?.trackingNumber === 'AM123456789' &&
      shippedOrder?.trackingUrl === 'https://example.com/suivi/AM123456789' &&
      Boolean(shippedOrder?.shippedAt)
  );
  const shipMail = await newEmails();
  check(
    'shipping email logged',
    shipMail.includes('expédiée') && shipMail.includes('AM123456789'),
    shipMail.split('\n')[1] ?? ''
  );
  await adminContext.close();

  section('Tracking after shipping');
  await page.goto(`${base}/fr/commande/suivi`, { waitUntil: 'domcontentloaded' });
  await page.locator('#orderNumber').fill(orderId.slice(-8));
  await page.locator('#email').fill('e2e@example.com');
  await page.getByRole('button', { name: 'Suivre la commande' }).click();
  await page.getByText('AM123456789').waitFor();
  const shippedTracking = await page.content();
  check(
    'tracking shows carrier and tracking number',
    shippedTracking.includes('DHL') && shippedTracking.includes('AM123456789') && shippedTracking.includes('Expédiée')
  );

  await context.close();
} finally {
  const e2eProducts = await prisma.product
    .findMany({ where: { title: 'Produit E2E' }, select: { images: { select: { url: true } } } })
    .catch(() => []);
  for (const product of e2eProducts) {
    for (const image of product.images) {
      if (image.url.startsWith('/uploads/')) {
        await unlink(path.join(process.cwd(), 'public', image.url)).catch(() => {});
      }
    }
  }
  await prisma.product.deleteMany({ where: { title: 'Produit E2E' } }).catch(() => {});
  await prisma.order.deleteMany({ where: { email: 'e2e@example.com' } }).catch(() => {});
  await prisma.user
    .deleteMany({ where: { email: { in: ['e2e-client@example.com', 'e2e-artisan@example.com'] } } })
    .catch(() => {});
  await prisma.product.update({ where: { slug: 'tapis-berbere' }, data: { stock: 3 } }).catch(() => {});
  console.log('\nCleaned up E2E data.');
  await prisma.$disconnect();
  await browser.close();
}

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  console.error('Failed checks:', failed.map((item) => item.name).join(', '));
  process.exit(1);
}
