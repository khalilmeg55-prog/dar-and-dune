'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { formatPrice, vatBreakdown } from '@/lib/money';

type CartItem = {
  productId: string;
  slug: string;
  artisanId: string;
  title: string;
  image: string | null;
  unitPriceCents: number;
  quantity: number;
  stock: number;
};

type CartData = { items: CartItem[]; subtotalCents: number };

export function CartView({ locale, dict }: { locale: string; dict: Dictionary }) {
  const { lines, ready, setQty, remove, count } = useCart();
  const [data, setData] = useState<CartData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(lines);

  useEffect(() => {
    if (!ready) return;
    if (lines.length === 0) {
      setData({ items: [], subtotalCents: 0 });
      setLoading(false);
      setError(null);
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
          setData(null);
        } else {
          setData(payload);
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

  const itemCount = useMemo(() => count, [count]);
  const grossCents = data?.subtotalCents ?? 0;
  const { vatCents } = vatBreakdown(grossCents);

  if (!ready || (loading && !data)) {
    return (
      <div className="card flex h-64 items-center justify-center text-sm text-ink-muted">
        {dict.common.loading}
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-20 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand-100 text-ink-muted">
          <ShoppingBag size={26} strokeWidth={1.5} />
        </span>
        <h2 className="mt-5 font-serif text-2xl text-ink">{dict.cart.empty}</h2>
        <p className="mt-2 max-w-sm text-sm text-ink-soft">{dict.cart.emptyText}</p>
        <Link href={`/${locale}/boutique`} className="btn-primary mt-7">
          {dict.cart.browse}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}{' '}
            <Link href={`/${locale}/boutique`} className="font-semibold underline">
              {dict.cart.browse}
            </Link>
          </div>
        ) : null}

        {loading ? <p className="text-xs text-ink-muted">{dict.common.loading}</p> : null}

        {data?.items.map((item) => (
          <div key={item.productId} className="card flex gap-4 p-4">
            <Link
              href={`/${locale}/produit/${item.slug}`}
              className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-sand-100"
            >
              {item.image ? (
                <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
              ) : null}
            </Link>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/${locale}/produit/${item.slug}`}
                    className="block truncate font-serif text-lg font-semibold text-ink hover:text-clay-600"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {formatPrice(item.unitPriceCents, locale)} · {dict.cart.unitPrice}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(item.productId)}
                  className="text-ink-muted transition hover:text-clay-600"
                  aria-label={dict.cart.remove}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1 rounded-full border border-ink/15 bg-white px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setQty(item.productId, item.quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100"
                    aria-label="-"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="min-w-7 text-center text-xs font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQty(item.productId, item.quantity + 1)}
                    disabled={item.quantity >= Math.min(item.stock, 10)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100 disabled:opacity-40"
                    aria-label="+"
                  >
                    <Plus size={13} />
                  </button>
                </div>
                <p className="text-sm font-bold text-ink">
                  {formatPrice(item.unitPriceCents * item.quantity, locale)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <aside>
        <div className="card sticky top-24 p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">{dict.cart.summary}</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between text-ink-soft">
              <dt>{dict.common.itemsCount.replace('{count}', String(itemCount))}</dt>
              <dd className="font-semibold text-ink">{formatPrice(grossCents, locale)}</dd>
            </div>
            <div className="flex items-center justify-between text-ink-soft">
              <dt>{dict.common.totalInclVat}</dt>
              <dd className="font-semibold text-ink">{formatPrice(grossCents, locale)}</dd>
            </div>
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <dt>{dict.common.vat}</dt>
              <dd>{formatPrice(vatCents, locale)}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-ink/10 pt-3 text-xs text-ink-muted">
              <dt>{dict.cart.shippingNote}</dt>
            </div>
          </dl>

          <Link
            href={`/${locale}/commande`}
            className={`btn-primary mt-5 w-full ${error || !data ? 'pointer-events-none opacity-60' : ''}`}
          >
            {dict.cart.checkout} <ArrowRight size={16} className="rtl:rotate-180" />
          </Link>

          <Link
            href={`/${locale}/boutique`}
            className="mt-3 block text-center text-xs font-semibold text-ink-soft underline-offset-2 hover:underline"
          >
            {dict.cart.continueShopping}
          </Link>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-olive-100/60 p-3 text-[11px] leading-relaxed text-olive-600">
            <ShieldCheck size={15} className="mt-0.5 shrink-0" />
            {dict.cart.artisanSupport}
          </div>
        </div>
      </aside>
    </div>
  );
}
