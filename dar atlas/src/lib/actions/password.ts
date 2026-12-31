'use server';

import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { dicts } from '@/lib/i18n/dictionaries';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { sendPasswordReset } from '@/lib/email';
import { requestOrigin } from '@/lib/site';

export type ResetState = { ok?: string; error?: string };

function authDict(locale: string) {
  return dicts[(isLocale(locale) ? locale : 'fr') as Locale].auth;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function requestPasswordReset(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = authDict(locale);
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();

  if (!email) return { error: t.fillAll };

  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomBytes(32).toString('hex');
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetTokenHash: hashToken(token),
        resetTokenExpiry: new Date(Date.now() + 60 * 60 * 1000)
      }
    });

    const origin = await requestOrigin();
    const safeLocale = isLocale(locale) ? locale : 'fr';
    const url = `${origin}/${safeLocale}/reinitialiser-mot-de-passe?token=${token}`;
    await sendPasswordReset({ to: user.email, name: user.name, url });
  }

  return { ok: t.forgotSent };
}

export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = authDict(locale);
  const token = String(formData.get('token') ?? '');
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm') ?? '');

  if (!token) return { error: t.resetInvalid };
  if (password.length < 8) return { error: t.passwordShort };
  if (password !== confirm) return { error: t.passwordMismatch };

  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash: hashToken(token),
      resetTokenExpiry: { gt: new Date() }
    }
  });

  if (!user) return { error: t.resetInvalid };

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      resetTokenHash: null,
      resetTokenExpiry: null,
      emailVerified: true,
      verifyTokenHash: null,
      verifyTokenExpiry: null
    }
  });

  return { ok: t.resetSuccess };
}
