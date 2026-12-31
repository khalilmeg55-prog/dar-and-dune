import { NextResponse } from 'next/server';
import { isLocale } from '@/lib/i18n/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawLocale = url.searchParams.get('locale') ?? 'fr';
  const locale = isLocale(rawLocale) ? rawLocale : 'fr';
  const target = new URL(`/${locale}/tableau-de-bord/paiements`, request.url);
  target.searchParams.set('refresh', '1');
  return NextResponse.redirect(target);
}
