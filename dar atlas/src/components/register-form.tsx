'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { UserRound, Store, UserPlus } from 'lucide-react';
import { register, type AuthState } from '@/lib/actions/auth';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { CITIES } from '@/lib/catalog';

export function RegisterForm({
  locale,
  dict,
  defaultRole
}: {
  locale: string;
  dict: Dictionary;
  defaultRole: 'CUSTOMER' | 'ARTISAN';
}) {
  const [role, setRole] = useState<'CUSTOMER' | 'ARTISAN'>(defaultRole);
  const [state, formAction, pending] = useActionState<AuthState, FormData>(register, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
      ) : null}

      <div>
        <span className="label">{dict.auth.accountType}</span>
        <div className="grid grid-cols-2 gap-2">
          <label
            className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium transition ${
              role === 'CUSTOMER'
                ? 'border-clay-500 bg-clay-50 text-clay-700'
                : 'border-ink/15 bg-white text-ink-soft hover:border-ink/30'
            }`}
          >
            <input
              type="radio"
              name="role"
              value="CUSTOMER"
              checked={role === 'CUSTOMER'}
              onChange={() => setRole('CUSTOMER')}
              className="sr-only"
            />
            <UserRound size={16} /> {dict.auth.customer}
          </label>
          <label
            className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium transition ${
              role === 'ARTISAN'
                ? 'border-clay-500 bg-clay-50 text-clay-700'
                : 'border-ink/15 bg-white text-ink-soft hover:border-ink/30'
            }`}
          >
            <input
              type="radio"
              name="role"
              value="ARTISAN"
              checked={role === 'ARTISAN'}
              onChange={() => setRole('ARTISAN')}
              className="sr-only"
            />
            <Store size={16} /> {dict.auth.artisan}
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="name" className="label">
          {dict.auth.name}
        </label>
        <input id="name" name="name" required className="input" autoComplete="name" />
      </div>

      <div>
        <label htmlFor="email" className="label">
          {dict.auth.email}
        </label>
        <input id="email" name="email" type="email" required className="input" autoComplete="email" />
      </div>

      <div>
        <label htmlFor="password" className="label">
          {dict.auth.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          className="input"
          autoComplete="new-password"
        />
      </div>

      {role === 'ARTISAN' ? (
        <div className="space-y-4 rounded-xl bg-sand-100 p-4">
          <div>
            <label htmlFor="storeName" className="label">
              {dict.auth.storeName}
            </label>
            <input
              id="storeName"
              name="storeName"
              className="input"
              placeholder={dict.auth.storeNamePlaceholder}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="city" className="label">
                {dict.auth.city}
              </label>
              <select id="city" name="city" className="input" defaultValue="">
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
                {dict.auth.phone}
              </label>
              <input id="phone" name="phone" type="tel" className="input" />
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-ink-muted">{dict.auth.artisanHint}</p>
        </div>
      ) : null}

      <button type="submit" disabled={pending} className="btn-primary w-full">
        <UserPlus size={16} /> {pending ? dict.common.loading : dict.auth.registerButton}
      </button>

      <p className="pt-2 text-center text-xs text-ink-soft">
        {dict.auth.haveAccount}{' '}
        <Link href={`/${locale}/connexion`} className="font-semibold text-clay-600 hover:underline">
          {dict.nav.login}
        </Link>
      </p>
    </form>
  );
}
