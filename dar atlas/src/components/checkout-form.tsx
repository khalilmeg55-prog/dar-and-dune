'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { interpolate } from '@/lib/i18n/config';
import { countries } from '@/lib/countries';
import { MAD_PER_EUR, formatMadCents, formatPrice, madPaymentAmountCents, vatBreakdown } from '@/lib/money';
import type { PaymentProvider } from '@/lib/payments';

type CartItem = {
  productId: string;
  slug: string;
  title: string;
  image: string | null;
  unitPriceCents: number;
  quantity: number;
};

type CartData = { items: CartItem[]; subtotalCents: number };

export function CheckoutForm({
  locale,
  dict,
  paymentProvider,
  paymentsUnavailable = false,
  defaults
}: {
  locale: string;
  dict: Dictionary;
  paymentProvider: PaymentProvider;
  paymentsUnavailable?: boolean;
  defaults: { email: string; name: string };
}) {
  const { lines, ready } = useCart();
  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [country, setCountry] = useState('FR');
  const [submitting, setSubmitting] = useState(false);
  const key = JSON.stringify(lines);

  useEffect(() => {
    if (!ready) return;
    if (lines.length === 0) {
      setCart({ items: [], subtotalCents: 0 });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: lines })
    })
      .then(async (response) => {
        const payload = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setError(payload.error === 'unavailable' ? dict.checkout.soldOut : dict.checkout.errorGeneric);
          setCart(null);
        } else {
          setCart(payload);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError(dict.checkout.errorGeneric);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  const subtotalCents = cart?.subtotalCents ?? 0;
  const totalCents = subtotalCents;
  const { netCents, vatCents } = vatBreakdown(totalCents);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart || cart.items.length === 0) return;
    if (paymentsUnavailable) {
      setError(dict.checkout.paymentsUnavailable);
      return;
    }
    const formData = new FormData(event.currentTarget);
    const customer = {
      email: String(formData.get('email') ?? '').trim(),
      fullName: String(formData.get('fullName') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      postalCode: String(formData.get('postalCode') ?? '').trim(),
      country
    };

    if (!customer.email || !customer.fullName || !customer.phone || !customer.address || !customer.city) {
      setError(dict.auth.fillAll);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lines, locale, customer })
      });
      const payload = await response.json();
      if (!response.ok || !payload.url) {
        setError(
          payload.error === 'unavailable'
            ? dict.checkout.soldOut
            : payload.error === 'payments_unavailable'
              ? dict.checkout.paymentsUnavailable
              : dict.checkout.errorGeneric
        );
        setSubmitting(false);
        return;
      }
      window.location.assign(payload.url);
    } catch {
      setError(dict.checkout.errorGeneric);
      setSubmitting(false);
    }
  }

  if (!ready || (loading && !cart)) {
    return <div className="card flex h-56 items-center justify-center text-sm text-ink-muted">{dict.checkout.loading}</div>;
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-16 text-center">
        <h2 className="font-serif text-2xl text-ink">{dict.checkout.emptyCart}</h2>
        <Link href={`/${locale}/boutique`} className="btn-primary mt-6">
          {dict.cart.browse}
        </Link>
      </div>
    );
  }

  const sectionNumber = 'flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-sand-50';
  const providerName =
    paymentProvider === 'PAYPAL'
      ? 'PayPal'
      : paymentProvider === 'CHARIPAY'
        ? 'ChariPay'
        : paymentProvider === 'STRIPE'
          ? 'Stripe'
          : dict.checkout.payment;
  const madTotal = formatMadCents(madPaymentAmountCents(totalCents), locale);

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}

        <section className="card p-6">
          <div className="flex items-center gap-3">
            <span className={sectionNumber}>1</span>
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">{dict.checkout.contact}</h2>
              <p className="text-xs text-ink-muted">{dict.checkout.contactText}</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="email" className="label">
                {dict.common.email}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                defaultValue={defaults.email}
                className="input"
                autoComplete="email"
              />
              <p className="mt-1 text-[11px] text-ink-muted">{dict.checkout.emailHint}</p>
            </div>
            <div>
              <label htmlFor="fullName" className="label">
                {dict.common.fullName}
              </label>
              <input
                id="fullName"
                name="fullName"
                required
                defaultValue={defaults.name}
                className="input"
                autoComplete="name"
              />
            </div>
            <div>
              <label htmlFor="phone" className="label">
                {dict.common.phone}
              </label>
              <input id="phone" name="phone" type="tel" required className="input" autoComplete="tel" />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center gap-3">
            <span className={sectionNumber}>2</span>
            <h2 className="font-serif text-xl font-semibold text-ink">{dict.checkout.shippingAddress}</h2>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-6">
            <div className="sm:col-span-6">
              <label htmlFor="address" className="label">
                {dict.common.address}
              </label>
              <input id="address" name="address" required className="input" autoComplete="street-address" />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="city" className="label">
                {dict.common.city}
              </label>
              <input id="city" name="city" required className="input" autoComplete="address-level2" />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="postalCode" className="label">
                {dict.common.postalCode} <span className="normal-case text-ink-muted">({dict.common.optional})</span>
              </label>
              <input id="postalCode" name="postalCode" className="input" autoComplete="postal-code" />
            </div>
            <div className="sm:col-span-6">
              <label htmlFor="country" className="label">
                {dict.common.country}
              </label>
              <select
                id="country"
                name="country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="input"
                autoComplete="country"
              >
                {countries.map((item) => (
                  <option key={item.code} value={item.code}>
                    {locale === 'ar' ? item.ar : locale === 'en' ? item.en : item.fr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-sand-100 p-4 text-xs text-ink-soft">
            <Truck size={17} className="mt-0.5 shrink-0 text-gold-600" />
            <div>
              <p className="font-semibold text-ink">{dict.product.intlShipping}</p>
              <p className="mt-0.5">{dict.product.intlShippingText}</p>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center gap-3">
            <span className={sectionNumber}>3</span>
            <h2 className="font-serif text-xl font-semibold text-ink">{dict.checkout.payment}</h2>
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-ink/10 bg-white p-4">
            <Lock size={17} className="mt-0.5 shrink-0 text-olive-600" />
            <div className="text-xs leading-relaxed text-ink-soft">
              <p className="text-sm font-semibold text-ink">
                {providerName} — {dict.checkout.secure}
              </p>
              <p className="mt-1">
                {paymentsUnavailable
                  ? dict.checkout.paymentsUnavailable
                  : paymentProvider === 'PAYPAL'
                    ? dict.checkout.paypalText
                    : paymentProvider === 'CHARIPAY'
                      ? dict.checkout.chariPayText
                      : dict.checkout.paymentText}
              </p>
              {paymentProvider === 'CHARIPAY' ? (
                <p className="mt-2 font-medium text-ink">
                  {interpolate(dict.checkout.madNotice, {
                    amount: madTotal,
                    rate: String(MAD_PER_EUR).replace('.', ',')
                  })}
                </p>
              ) : null}
            </div>
          </div>
          {paymentsUnavailable ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-800">
              {dict.checkout.paymentsUnavailable}
            </p>
          ) : paymentProvider === 'DEMO' ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-800">
              {dict.checkout.demoNotice}
            </p>
          ) : null}
        </section>
      </div>

      <aside>
        <div className="card sticky top-24 overflow-hidden">
          <div className="border-b border-ink/5 bg-sand-100/60 px-6 py-4">
            <h2 className="font-serif text-xl font-semibold text-ink">{dict.checkout.summary}</h2>
          </div>
          <div className="max-h-72 space-y-4 overflow-y-auto px-6 py-5">
            {cart.items.map((item) => (
              <div key={item.productId} className="flex items-center gap-3">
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
              <dd className="font-semibold text-ink">DHL</dd>
            </div>
            <div className="flex justify-between border-t border-ink/10 pt-3 text-base">
              <dt className="font-semibold text-ink">{dict.common.totalInclVat}</dt>
              <dd className="font-serif text-xl font-bold text-ink">{formatPrice(totalCents, locale)}</dd>
            </div>
          </dl>
          <div className="px-6 pb-6">
            <button
              type="submit"
              disabled={submitting || paymentsUnavailable}
              className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? dict.checkout.processing
                : interpolate(dict.checkout.placeOrder, { total: formatPrice(totalCents, locale) })}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              <ShieldCheck size={12} /> {dict.checkout.secure}
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}
