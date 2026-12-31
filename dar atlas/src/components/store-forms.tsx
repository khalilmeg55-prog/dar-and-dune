'use client';

import { useActionState } from 'react';
import { updatePassword, updateStore, type FormState } from '@/lib/actions/products';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { CITIES } from '@/lib/catalog';

export function StoreForm({
  locale,
  dict,
  defaults
}: {
  locale: string;
  dict: Dictionary;
  defaults: { storeName: string; storeDescription: string; city: string; phone: string };
}) {
  const t = dict.dashboard.storeForm;
  const [state, formAction, pending] = useActionState<FormState, FormData>(updateStore, {});

  return (
    <form action={formAction} className="card space-y-4 p-6">
      <input type="hidden" name="locale" value={locale} />
      <div>
        <h2 className="font-serif text-xl font-semibold text-ink">{t.title}</h2>
        <p className="mt-1 text-[11px] text-ink-muted">{t.subtitle}</p>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {t.saved}
        </p>
      ) : null}

      <div>
        <label htmlFor="storeName" className="label">
          {t.storeName} *
        </label>
        <input id="storeName" name="storeName" required defaultValue={defaults.storeName} className="input" />
      </div>

      <div>
        <label htmlFor="storeDescription" className="label">
          {t.description}
        </label>
        <textarea
          id="storeDescription"
          name="storeDescription"
          rows={4}
          defaultValue={defaults.storeDescription}
          className="input resize-y"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className="label">
            {t.city}
          </label>
          <select id="city" name="city" defaultValue={defaults.city} className="input">
            <option value="">—</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="phone" className="label">
            {t.phone}
          </label>
          <input id="phone" name="phone" type="tel" defaultValue={defaults.phone} className="input" />
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? dict.common.saving : t.save}
      </button>
    </form>
  );
}

export function PasswordForm({ locale, dict }: { locale: string; dict: Dictionary }) {
  const t = dict.dashboard.storeForm;
  const [state, formAction, pending] = useActionState<FormState, FormData>(updatePassword, {});

  return (
    <form action={formAction} className="card space-y-4 p-6">
      <input type="hidden" name="locale" value={locale} />
      <h2 className="font-serif text-xl font-semibold text-ink">{t.passwordTitle}</h2>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {t.passwordUpdated}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="currentPassword" className="label">
            {t.currentPassword}
          </label>
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            required
            className="input"
            autoComplete="current-password"
          />
        </div>
        <div>
          <label htmlFor="newPassword" className="label">
            {t.newPassword}
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            required
            minLength={8}
            className="input"
            autoComplete="new-password"
          />
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn-dark">
        {pending ? dict.common.saving : t.updatePassword}
      </button>
    </form>
  );
}
