'use client';

import { useActionState } from 'react';
import { FileText, MapPin, PackageSearch, Truck } from 'lucide-react';
import { trackOrder, type TrackState } from '@/lib/actions/tracking';
import { StatusBadge } from './status-badge';
import { formatDate, formatPrice } from '@/lib/money';
import { countryName } from '@/lib/countries';
import { interpolate } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function TrackOrderForm({ locale, dict }: { locale: string; dict: Dictionary }) {
  const [state, formAction, pending] = useActionState<TrackState, FormData>(trackOrder, {});

  return (
    <div className="space-y-6">
      <form action={formAction} className="card space-y-4 p-6">
        <input type="hidden" name="locale" value={locale} />

        {state.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="orderNumber" className="label">
              {dict.tracking.orderNumber}
            </label>
            <input
              id="orderNumber"
              name="orderNumber"
              required
              placeholder="A1B2C3D4"
              className="input uppercase"
            />
            <p className="mt-1 text-[11px] text-ink-muted">{dict.tracking.orderNumberHint}</p>
          </div>
          <div>
            <label htmlFor="email" className="label">
              {dict.common.email}
            </label>
            <input id="email" name="email" type="email" required className="input" autoComplete="email" />
          </div>
        </div>

        <button type="submit" disabled={pending} className="btn-primary">
          <PackageSearch size={16} /> {pending ? dict.common.loading : dict.tracking.submit}
        </button>
      </form>

      {state.order ? (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-sand-100/60 px-6 py-4">
            <p className="font-serif text-lg font-semibold text-ink">#{state.order.short}</p>
            <StatusBadge status={state.order.status} dict={dict} />
          </div>
          <div className="grid gap-5 px-6 py-5 text-sm sm:grid-cols-2">
            <div className="space-y-2 text-ink-soft">
              <p>
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {dict.tracking.placedOn}
                </span>
                <br />
                {formatDate(new Date(state.order.createdAt), locale)}
              </p>
              <p>
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {dict.tracking.items}
                </span>
                <br />
                {interpolate(dict.common.itemsCount, { count: state.order.itemsCount })} ·{' '}
                {formatPrice(state.order.totalCents, locale)}
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin size={14} className="mt-0.5 shrink-0 text-gold-600" />
                {state.order.city}, {countryName(state.order.country, locale)}
              </p>
            </div>

            <div className="space-y-3">
              {state.order.trackingNumber ? (
                <div className="rounded-xl bg-sand-100/70 p-4 text-xs text-ink-soft">
                  <p className="flex items-center gap-1.5 font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    <Truck size={13} /> {dict.tracking.trackingNumber}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-ink">{state.order.trackingNumber}</p>
                  {state.order.carrier ? <p className="mt-0.5">{state.order.carrier}</p> : null}
                  {state.order.trackingUrl ? (
                    <a
                      href={state.order.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block font-semibold text-clay-600 underline-offset-2 hover:underline"
                    >
                      {dict.tracking.openTracking}
                    </a>
                  ) : null}
                </div>
              ) : null}

              {state.order.status !== 'PENDING' ? (
                <a href={state.order.invoicePath} className="btn-outline w-full">
                  <FileText size={15} /> {dict.tracking.invoice}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
