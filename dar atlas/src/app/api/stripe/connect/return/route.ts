import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getStripe } from '@/lib/stripe';
import { syncArtisanPendingPayouts } from '@/lib/payouts';
import { isLocale } from '@/lib/i18n/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawLocale = url.searchParams.get('locale') ?? 'fr';
  const locale = isLocale(rawLocale) ? rawLocale : 'fr';
  const target = new URL(`/${locale}/tableau-de-bord/paiements`, request.url);

  const stripe = getStripe();
  const user = await getCurrentUser();

  if (!stripe || !user?.stripeAccountId) {
    target.searchParams.set('error', 'stripe');
    return NextResponse.redirect(target);
  }

  try {
    const account = await stripe.accounts.retrieve(user.stripeAccountId);
    const onboarded = Boolean(account.details_submitted && account.capabilities?.transfers === 'active');
    await prisma.user.update({ where: { id: user.id }, data: { stripeOnboarded: onboarded } });
    if (onboarded) await syncArtisanPendingPayouts(user.id);
  } catch (error) {
    console.error('Stripe Connect return failed', error);
    target.searchParams.set('error', 'stripe');
  }

  return NextResponse.redirect(target);
}
