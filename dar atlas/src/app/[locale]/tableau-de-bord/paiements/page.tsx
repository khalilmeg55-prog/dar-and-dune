import { CreditCard, ExternalLink, ShieldCheck } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isStripeEnabled } from '@/lib/stripe';
import { formatDate, formatPrice } from '@/lib/money';
import { startConnectOnboarding } from '@/lib/actions/payments';

export const dynamic = 'force-dynamic';

const payoutStyles: Record<string, string> = {
  SENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  PROCESSING: 'bg-amber-50 text-amber-800 border-amber-200',
  PENDING: 'bg-sand-100 text-ink-soft border-ink/10'
};

export default async function PaymentsPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; refresh?: string }>;
}) {
  const { locale } = await params;
  const filters = await searchParams;
  const dict = getDictionary(locale);
  const user = await getCurrentUser();
  if (!user) return null;

  const payouts = await prisma.payout.findMany({
    where: { artisanId: user.id },
    include: { order: { select: { id: true } } },
    orderBy: { createdAt: 'desc' },
    take: 30
  });

  const t = dict.dashboard.paymentsPage;
  const stripeEnabled = isStripeEnabled();
  const statusLabel = !stripeEnabled
    ? t.notConnected
    : user.stripeOnboarded
      ? t.connected
      : user.stripeAccountId
        ? t.pending
        : t.notConnected;

  const buttonLabel = user.stripeAccountId ? t.resume : t.onboard;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl text-ink">{t.title}</h2>
        <p className="mt-1 text-sm text-ink-soft">{t.subtitle}</p>
      </div>

      {!stripeEnabled ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {t.noStripe}
        </p>
      ) : null}

      {filters.refresh ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {t.pending}
        </p>
      ) : null}

      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full ${
                user.stripeOnboarded && stripeEnabled
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-sand-100 text-ink-muted'
              }`}
            >
              {user.stripeOnboarded && stripeEnabled ? <ShieldCheck size={19} /> : <CreditCard size={19} />}
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{t.status}</p>
              <p className="mt-0.5 font-serif text-lg text-ink">{statusLabel}</p>
              {user.stripeAccountId ? (
                <p className="mt-0.5 text-[11px] text-ink-muted">{user.stripeAccountId}</p>
              ) : null}
            </div>
          </div>

          {stripeEnabled && !user.stripeOnboarded ? (
            <form action={startConnectOnboarding}>
              <input type="hidden" name="locale" value={locale} />
              <button type="submit" className="btn-primary">
                <ExternalLink size={15} /> {buttonLabel}
              </button>
            </form>
          ) : null}
        </div>
        <p className="mt-4 border-t border-ink/10 pt-4 text-xs leading-relaxed text-ink-soft">{t.note}</p>
      </div>

      <div>
        <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">{t.payouts}</h3>

        {payouts.length === 0 ? (
          <div className="card px-6 py-12 text-center text-sm text-ink-soft">{t.noPayouts}</div>
        ) : (
          <div className="card divide-y divide-ink/5 overflow-hidden">
            {payouts.map((payout) => {
              const statusText =
                payout.status === 'SENT'
                  ? t.sent
                  : payout.status === 'FAILED'
                    ? t.failed
                    : t.processing;
              return (
                <div key={payout.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {t.order} #{payout.order.id.slice(-8).toUpperCase()}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{formatDate(payout.createdAt, locale)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-semibold text-ink">{formatPrice(payout.amountCents, locale)}</p>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                        payoutStyles[payout.status] ?? payoutStyles.PENDING
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {filters.error === 'stripe' ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{t.noStripe}</p>
      ) : null}
    </div>
  );
}
