'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { getStripe } from '@/lib/stripe';
import { requestOrigin } from '@/lib/site';

export async function startConnectOnboarding(formData: FormData) {
  const locale = String(formData.get('locale') ?? 'fr');
  const user = await requireUser(locale, ['ARTISAN']);
  const stripe = getStripe();

  if (!stripe) {
    redirect(`/${locale}/tableau-de-bord/paiements?error=stripe`);
  }

  let accountId = user.stripeAccountId;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      country: process.env.STRIPE_CONNECT_COUNTRY || 'FR',
      email: user.email,
      capabilities: { transfers: { requested: true } },
      metadata: { userId: user.id }
    });
    accountId = account.id;
    await prisma.user.update({ where: { id: user.id }, data: { stripeAccountId: accountId } });
  }

  const origin = await requestOrigin();
  const link = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${origin}/api/stripe/connect/refresh?locale=${locale}`,
    return_url: `${origin}/api/stripe/connect/return?locale=${locale}`,
    type: 'account_onboarding'
  });

  redirect(link.url);
}
