import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { SignJWT, jwtVerify } from 'jose';
import { redirect } from 'next/navigation';
import { prisma } from './db';
import { authSecret } from './secrets';

const COOKIE_NAME = 'souk_atlas_session';

function secretKey(): Uint8Array {
  return new TextEncoder().encode(authSecret());
}

export type SessionPayload = {
  sub: string;
  email: string;
  role: string;
  name: string;
};

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secretKey());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30
  });
}

export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      email: String(payload.email ?? ''),
      role: String(payload.role ?? 'CUSTOMER'),
      name: String(payload.name ?? '')
    };
  } catch {
    return null;
  }
});

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.sub } });
});

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function requireUser(locale: string, roles?: string[]) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/${locale}/connexion`);
  }
  if (roles && !roles.includes(user.role)) {
    if (user.role === 'ADMIN') redirect(`/${locale}/admin`);
    if (user.role === 'ARTISAN') redirect(`/${locale}/tableau-de-bord`);
    redirect(`/${locale}`);
  }
  return user;
}
