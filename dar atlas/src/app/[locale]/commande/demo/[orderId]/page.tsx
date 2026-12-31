import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CreditCard } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { selectedPaymentProvider } from '@/lib/payments';
import { formatPrice, vatBreakdown } from '@/lib/money';
import { countryName } from '@/lib/countries';
import { DemoPayButton } from '@/components/demo-pay-button';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; orderId: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.demo.title };
}

export default async function DemoPaymentPage({
  params
}: {
  params: Promise<{ locale: string; orderId: string }>;
}) {
  const { locale, orderId } = await params;
  const dict = getDictionary(locale);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true }
  });

  if (!order) {
    return (
      <div className="container-page flex flex-col items-center py-24 text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.tracking.notFound}</h1>
        <Link href={`/${locale}/boutique`} className="btn-primary mt-8">
          {dict.cart.browse}
        </Link>
      </div>
    );
  }

  if (order.status !== 'PENDING') {
    redirect(`/${locale}/commande/merci?order=${order.id}`);
  }

  const demoAvailable = selectedPaymentProvider() === 'DEMO';
  const totalLabel = formatPrice(order.totalCents, locale);
  const { netCents, vatCents } = vatBreakdown(order.subtotalCents);

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <CreditCard size={22} />
          </span>
          <h1 className="mt-4 font-serif text-4xl text-ink">{dict.demo.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dict.demo.notice}</p>
        </header>

        <div className="card mt-8 overflow-hidden">
          <div className="border-b border-ink/10 bg-sand-100/60 px-6 py-4">
            <p className="font-serif text-lg font-semibold text-ink">
              {dict.success.orderNumber.replace('{id}', order.id.slice(-8).toUpperCase())}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{order.email}</p>
          </div>

          <div className="space-y-4 px-6 py-5">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-sand-100">
                  {item.image ? <img src={item.image} alt={item.title} className="h-full w-full object-cover" /> : null}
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
              <dd className="font-serif text-xl font-bold text-ink">{totalLabel}</dd>
            </div>
          </dl>

          <div className="border-t border-ink/10 px-6 py-5">
            <p className="text-xs leading-relaxed text-ink-soft">
              {order.fullName}
              <br />
              {order.address}
              <br />
              {order.city} {order.postalCode ?? ''}
              <br />
              {countryName(order.country, locale)}
            </p>
          </div>
        </div>

        <div className="mt-6">
          {demoAvailable ? (
            <DemoPayButton orderId={order.id} locale={locale} dict={dict} totalLabel={totalLabel} />
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              {dict.demo.disabled}
            </p>
          )}
          <Link
            href={`/${locale}/panier`}
            className="mt-4 block text-center text-xs font-semibold text-ink-soft underline-offset-2 hover:underline"
          >
            {dict.demo.back}
          </Link>
        </div>
      </div>
    </div>
  );
}
