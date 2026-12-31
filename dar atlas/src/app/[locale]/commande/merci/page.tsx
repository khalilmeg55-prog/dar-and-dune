import Link from 'next/link';
import { CheckCircle2, FileText, MapPin, PackageSearch } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { formatDate, formatPrice, vatBreakdown } from '@/lib/money';
import { countryName } from '@/lib/countries';
import { invoicePath } from '@/lib/invoice';
import { markOrderPaid } from '@/lib/orders';
import { getStripe } from '@/lib/stripe';
import { syncPayouts, recordChariPayPayouts, recordPayPalPayouts } from '@/lib/payouts';
import { retrieveChariPaySession } from '@/lib/charipay';
import { getPayPalOrder, paypalCaptureFromOrder } from '@/lib/paypal';
import { StatusBadge } from '@/components/status-badge';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.success.title };
}

const PAID_CHARIPAY_STATUSES = ['PAID', 'SUCCEEDED', 'COMPLETED', 'CAPTURED'];

export default async function ThankYouPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ order?: string; demo?: string; session?: string; provider?: string }>;
}) {
  const { locale } = await params;
  const { order: orderId, demo, session: sessionId } = await searchParams;
  const dict = getDictionary(locale);

  let order = orderId
    ? await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } })
    : null;

  if (order && order.status === 'PENDING') {
    let paid = false;

    if (order.paymentProvider === 'STRIPE' && sessionId) {
      const stripe = getStripe();
      if (stripe) {
        try {
          const session = await stripe.checkout.sessions.retrieve(sessionId);
          paid = session.payment_status === 'paid';
        } catch (error) {
          console.error('Stripe session verification failed', error);
        }
      }
    } else if (order.paymentProvider === 'CHARIPAY' && order.charipaySessionId) {
      const remote = await retrieveChariPaySession(order.charipaySessionId);
      paid = PAID_CHARIPAY_STATUSES.includes((remote?.status ?? '').toUpperCase());
    } else if (order.paymentProvider === 'PAYPAL' && order.paypalOrderId) {
      try {
        const result = paypalCaptureFromOrder(await getPayPalOrder(order.paypalOrderId));
        paid =
          result.status === 'COMPLETED' &&
          Boolean(
            result.amount &&
              result.amount.cents === order.totalCents &&
              result.amount.currency === 'EUR'
          );
        if (paid && result.captureId) {
          await prisma.order.updateMany({
            where: { id: order.id, paypalCaptureId: null },
            data: { paypalCaptureId: result.captureId }
          });
        }
      } catch (error) {
        console.error('PayPal order verification failed', error);
      }
    }

    if (paid) {
      await markOrderPaid(order.id);
      if (order.paymentProvider === 'STRIPE') await syncPayouts(order.id);
      if (order.paymentProvider === 'CHARIPAY') await recordChariPayPayouts(order.id);
      if (order.paymentProvider === 'PAYPAL') await recordPayPalPayouts(order.id);
      order = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true } });
    }
  }

  const short = order ? order.id.slice(-8).toUpperCase() : '';
  const invoiceAvailable = order ? ['PAID', 'SHIPPED', 'DELIVERED'].includes(order.status) : false;
  const { netCents, vatCents } = order
    ? vatBreakdown(order.subtotalCents)
    : { netCents: 0, vatCents: 0 };

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <header className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-olive-100 text-olive-600">
            <CheckCircle2 size={26} />
          </span>
          <h1 className="mt-4 font-serif text-4xl text-ink">{dict.success.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dict.success.text}</p>
          {demo === '1' ? (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
              {dict.success.demoNote}
            </p>
          ) : null}
        </header>

        {order ? (
          <div className="card mt-8 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-sand-100/60 px-6 py-4">
              <div>
                <p className="font-serif text-lg font-semibold text-ink">
                  {dict.success.orderNumber.replace('{id}', short)}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {dict.success.email} {order.email}
                </p>
              </div>
              <StatusBadge status={order.status} dict={dict} />
            </div>

            {order.status === 'PENDING' ? (
              <p className="border-b border-ink/10 bg-amber-50 px-6 py-3 text-xs text-amber-800">
                {dict.success.pendingNote}
              </p>
            ) : null}

            <div className="px-6 py-5">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                {dict.success.items}
              </h2>
              <div className="mt-4 space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-sand-100">
                      {item.image ? (
                        <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
                      <p className="text-[11px] text-ink-muted">× {item.quantity}</p>
                    </div>
                    <p className="text-xs font-semibold text-ink">
                      {formatPrice(item.unitPriceCents * item.quantity, locale)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <dl className="space-y-2.5 border-t border-ink/10 px-6 py-5 text-sm">
              <div className="flex justify-between text-ink-soft">
                <dt>{dict.common.totalExclVat}</dt>
                <dd className="font-semibold text-ink">{formatPrice(netCents, locale)}</dd>
              </div>
              <div className="flex justify-between text-ink-soft">
                <dt>{dict.common.vat}</dt>
                <dd className="font-semibold text-ink">{formatPrice(vatCents, locale)}</dd>
              </div>
              <div className="flex justify-between text-ink-soft">
                <dt>{dict.common.shipping}</dt>
                <dd className="font-semibold text-ink">
                  {order.shippingCents > 0 ? formatPrice(order.shippingCents, locale) : 'DHL'}
                </dd>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-3 text-base">
                <dt className="font-semibold text-ink">{dict.common.totalInclVat}</dt>
                <dd className="font-serif text-xl font-bold text-ink">{formatPrice(order.totalCents, locale)}</dd>
              </div>
            </dl>

            <div className="border-t border-ink/10 px-6 py-5">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                {dict.success.deliveredTo}
              </h2>
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                <MapPin size={14} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  {order.fullName}
                  <br />
                  {order.address}
                  <br />
                  {order.city} {order.postalCode ?? ''}
                  <br />
                  {countryName(order.country, locale)}
                  <br />
                  <span className="text-ink-muted">
                    {dict.tracking.placedOn} {formatDate(order.createdAt, locale)}
                  </span>
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-ink/10 px-6 py-5">
              <Link href={`/${locale}/commande/suivi`} className="btn-primary btn-sm">
                <PackageSearch size={15} /> {dict.success.trackingLink}
              </Link>
              {invoiceAvailable ? (
                <a href={invoicePath(order.id)} className="btn-outline btn-sm">
                  <FileText size={15} /> {dict.success.invoiceLink}
                </a>
              ) : null}
              <Link href={`/${locale}/boutique`} className="btn-outline btn-sm">
                {dict.success.continue}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 text-center">
            <Link href={`/${locale}/boutique`} className="btn-primary">
              {dict.success.continue}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
