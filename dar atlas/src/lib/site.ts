import 'server-only';
import { headers } from 'next/headers';

function cleanUrl(value: string | undefined | null): string | null {
  if (!value) return null;
  const first = value.split(',')[0].trim();
  return first ? first.replace(/\/$/, '') : null;
}

export async function requestOrigin(): Promise<string> {
  const list = await headers();
  const host = cleanUrl(list.get('x-forwarded-host')) ?? cleanUrl(list.get('host'));
  if (host) {
    const proto = cleanUrl(list.get('x-forwarded-proto')) ?? 'http';
    return `${proto}://${host}`;
  }
  return configuredSiteUrl();
}

/**
 * URL publique du site. Sur Netlify, les variables URL (URL de production) et
 * DEPLOY_PRIME_URL (URL de la preview en cours) sont injectees automatiquement.
 */
export function configuredSiteUrl(): string {
  return (
    cleanUrl(process.env.NEXT_PUBLIC_SITE_URL) ??
    cleanUrl(process.env.DEPLOY_PRIME_URL) ??
    cleanUrl(process.env.URL) ??
    'http://localhost:3000'
  );
}
