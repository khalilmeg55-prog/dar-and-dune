'use server';

import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { createSession, destroySession } from '@/lib/auth';
import { dicts } from '@/lib/i18n/dictionaries';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { slugify } from '@/lib/slug';
import { sendVerificationEmail } from '@/lib/email';
import { requestOrigin } from '@/lib/site';

export type AuthState = { error?: string };
export type VerifyState = { ok?: string; error?: string };

function authDict(locale: string) {
  return dicts[(isLocale(locale) ? locale : 'fr') as Locale].auth;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function issueVerification(user: { id: string; email: string; name: string }, locale: string) {
  const token = randomBytes(32).toString('hex');
  await prisma.user.update({
    where: { id: user.id },
    data: {
      verifyTokenHash: hashToken(token),
      verifyTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000)
    }
  });

  const origin = await requestOrigin();
  const safeLocale = isLocale(locale) ? locale : 'fr';
  const url = `${origin}/api/auth/verify-email?token=${token}&locale=${safeLocale}`;
  await sendVerificationEmail({ to: user.email, name: user.name, url });
}

function homeFor(locale: string, role: string) {
  if (role === 'ADMIN') return `/${locale}/admin`;
  if (role === 'ARTISAN') return `/${locale}/tableau-de-bord`;
  return `/${locale}`;
}

function safeNext(raw: string | null) {
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

async function uniqueStoreSlug(base: string) {
  const root = slugify(base) || 'atelier';
  let candidate = root;
  let counter = 1;
  while (await prisma.user.findUnique({ where: { storeSlug: candidate } })) {
    counter += 1;
    candidate = `${root}-${counter}`;
  }
  return candidate;
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = authDict(locale);
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next')?.toString() ?? null);

  if (!email || !password) return { error: t.fillAll };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: t.invalidCredentials };

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return { error: t.invalidCredentials };

  await createSession({ sub: user.id, email: user.email, role: user.role, name: user.name });
  redirect(next ?? homeFor(locale, user.role));
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = authDict(locale);
  const role = formData.get('role') === 'ARTISAN' ? 'ARTISAN' : 'CUSTOMER';
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const storeName = String(formData.get('storeName') ?? '').trim();
  const city = String(formData.get('city') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();

  if (!name || !email || !password) return { error: t.fillAll };
  if (password.length < 8) return { error: t.passwordShort };
  if (role === 'ARTISAN' && !storeName) return { error: t.storeRequired };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: t.emailExists };

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      city: city || null,
      phone: phone || null,
      storeName: role === 'ARTISAN' ? storeName : null,
      storeSlug: role === 'ARTISAN' ? await uniqueStoreSlug(storeName) : null,
      storeDescription: null,
      emailVerified: true
    }
  });

  await createSession({ sub: user.id, email: user.email, role: user.role, name: user.name });
  redirect(homeFor(locale, user.role));
}

export async function resendVerification(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = authDict(locale);
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();

  if (!email) return { error: t.fillAll };

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) {
    await issueVerification(user, locale);
  }

  return { ok: t.verifySent };
}

export async function logout() {
  await destroySession();
  redirect('/');
}
