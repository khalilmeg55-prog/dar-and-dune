'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { LogIn } from 'lucide-react';
import { login, type AuthState } from '@/lib/actions/auth';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function LoginForm({
  locale,
  dict,
  next,
  showDemo
}: {
  locale: string;
  dict: Dictionary;
  next: string;
  showDemo: boolean;
}) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(login, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
      ) : null}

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
          className="input"
          autoComplete="current-password"
        />
      </div>

      <div className="flex justify-end text-xs">
        <Link
          href={`/${locale}/mot-de-passe-oublie`}
          className="font-semibold text-clay-600 hover:underline"
        >
          {dict.auth.forgotPassword}
        </Link>
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        <LogIn size={16} /> {pending ? dict.common.loading : dict.auth.loginButton}
      </button>

      {showDemo ? (
        <div className="rounded-xl bg-sand-100 px-4 py-3 text-[11px] leading-relaxed text-ink-soft">
          <p className="font-semibold uppercase tracking-[0.12em] text-ink-muted">{dict.auth.demoAccounts}</p>
          <p className="mt-1">{dict.auth.demoCustomer}</p>
          <p>{dict.auth.demoArtisan}</p>
        </div>
      ) : null}

      <p className="pt-2 text-center text-xs text-ink-soft">
        {dict.auth.noAccount}{' '}
        <Link href={`/${locale}/inscription`} className="font-semibold text-clay-600 hover:underline">
          {dict.nav.register}
        </Link>
      </p>
    </form>
  );
}
