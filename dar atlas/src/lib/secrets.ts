import 'server-only';

const DEV_SECRET = 'souk-atlas-dev-secret-change-me-in-production';

export function authSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();

  if (process.env.NODE_ENV !== 'production') {
    return configured || DEV_SECRET;
  }

  if (
    !configured ||
    configured.length < 32 ||
    configured.startsWith('CHANGER_') ||
    configured.startsWith('change-me') ||
    configured === DEV_SECRET
  ) {
    throw new Error(
      'AUTH_SECRET manquant ou invalide. Generez-le avec "openssl rand -hex 32" et renseignez-le dans .env.'
    );
  }

  return configured;
}
