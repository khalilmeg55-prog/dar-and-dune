import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { isLocale } from '@/lib/i18n/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') ?? '';
  const rawLocale = url.searchParams.get('locale') ?? 'fr';
  const locale = isLocale(rawLocale) ? rawLocale : 'fr';
  const target = new URL(`/${locale}/verification-email`, request.url);

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    target.searchParams.set('status', 'invalid');
    return NextResponse.redirect(target);
  }

  const hash = createHash('sha256').update(token).digest('hex');
  const user = await prisma.user.findFirst({
    where: { verifyTokenHash: hash, verifyTokenExpiry: { gt: new Date() } }
  });

  if (!user) {
    target.searchParams.set('status', 'invalid');
    return NextResponse.redirect(target);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: true, verifyTokenHash: null, verifyTokenExpiry: null }
  });

  target.searchParams.set('status', 'ok');
  target.searchParams.set('email', user.email);
  return NextResponse.redirect(target);
}
