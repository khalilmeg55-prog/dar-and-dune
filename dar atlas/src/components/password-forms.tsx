'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { KeyRound, MailCheck, Send } from 'lucide-react';
import {
  requestPasswordReset,
  resetPassword,
  type ResetState
} from '@/lib/actions/password';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function ForgotPasswordForm({ locale, dict }: { locale: string; dict: Dictionary }) {
  const [state, formAction, pending] = useActionState<ResetState, FormData>(requestPasswordReset, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <MailCheck size={15} className="mt-0.5 shrink-0" /> {state.ok}
        </p>
      ) : null}

      <div>
        <label htmlFor="email" className="label">
          {dict.auth.email}
        </label>
        <input id="email" name="email" type="email" required className="input" autoComplete="email" />
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        <Send size={16} /> {pending ? dict.common.loading : dict.auth.forgotButton}
      </button>

      <p className="pt-2 text-center text-xs text-ink-soft">
        <Link href={`/${locale}/connexion`} className="font-semibold text-clay-600 hover:underline">
          {dict.auth.backToLogin}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({
  locale,
  dict,
  token
}: {
  locale: string;
  dict: Dictionary;
  token: string;
}) {
  const [state, formAction, pending] = useActionState<ResetState, FormData>(resetPassword, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {state.ok}{' '}
          <Link href={`/${locale}/connexion`} className="font-semibold underline">
            {dict.auth.loginButton}
          </Link>
        </p>
      ) : null}

      <div>
        <label htmlFor="password" className="label">
          {dict.auth.newPassword}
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

      <div>
        <label htmlFor="confirm" className="label">
          {dict.auth.confirmPassword}
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={8}
          className="input"
          autoComplete="new-password"
        />
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        <KeyRound size={16} /> {pending ? dict.common.loading : dict.auth.resetButton}
      </button>

      <p className="pt-2 text-center text-xs text-ink-soft">
        <Link href={`/${locale}/mot-de-passe-oublie`} className="font-semibold text-clay-600 hover:underline">
          {dict.auth.forgotPassword}
        </Link>
      </p>
    </form>
  );
}
