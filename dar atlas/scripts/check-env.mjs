const secret = (process.env.AUTH_SECRET ?? '').trim();
const devSecret = 'souk-atlas-dev-secret-change-me-in-production';

if (
  !secret ||
  secret.length < 32 ||
  secret.startsWith('CHANGER_') ||
  secret.startsWith('change-me') ||
  secret === devSecret
) {
  console.error(
    '[Dar & Dune] AUTH_SECRET manquant ou invalide. Generez-le avec "openssl rand -hex 32" et renseignez-le dans .env.'
  );
  process.exit(1);
}

const paypalClientId = (process.env.PAYPAL_CLIENT_ID ?? '').trim();
const paypalClientSecret = (process.env.PAYPAL_CLIENT_SECRET ?? '').trim();
const paypalMode = (process.env.PAYPAL_MODE ?? 'sandbox').trim().toLowerCase();

if (Boolean(paypalClientId) !== Boolean(paypalClientSecret)) {
  console.error(
    '[Dar & Dune] PAYPAL_CLIENT_ID et PAYPAL_CLIENT_SECRET doivent etre renseignes ensemble.'
  );
  process.exit(1);
}

if (paypalMode !== 'sandbox' && paypalMode !== 'live') {
  console.error('[Dar & Dune] PAYPAL_MODE doit valoir "sandbox" ou "live".');
  process.exit(1);
}

if (paypalClientId && !process.env.PAYPAL_WEBHOOK_ID?.trim()) {
  console.warn(
    '[Dar & Dune] PAYPAL_WEBHOOK_ID est vide : le retour PayPal fonctionne, mais les webhooks sont desactives.'
  );
}
