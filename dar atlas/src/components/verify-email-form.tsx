'use client';

import { useActionState } from 'react';
import { MailCheck, Send } from 'lucide-react';
import { resendVerification, type VerifyState } from '@/lib/actions/auth';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function VerifyEmailForm({
  locale,
  dict,
  defaultEmail
}: {
  locale: string;
  dict: Dictionary;
  defaultEmail: string;
}) {
  const [state, formAction, pending] = useActionState<VerifyState, FormData>(resendVerification, {});

  return (
    <form action={formAction} className="space-y-3">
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
        <label htmlFor="verify-email" className="label">
          {dict.auth.email}
        </label>
        <input
          id="verify-email"
          name="email"
          type="email"
          required
          defaultValue={defaultEmail}
          className="input"
          autoComplete="email"
        />
      </div>

      <button type="submit" disabled={pending} className="btn-outline w-full">
        <Send size={15} /> {pending ? dict.common.loading : dict.auth.verifyButton}
      </button>
    </form>
  );
}
