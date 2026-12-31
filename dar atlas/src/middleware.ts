import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, locales } from '@/lib/i18n/config';

const PUBLIC_FILE = /\.(.*)$/;

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/uploads') ||
    pathname.startsWith('/images') ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const first = segments[0];

  if (first && (locales as readonly string[]).includes(first)) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-locale', first);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set('x-locale', first);
    return response;
  }

  const target = new URL(`/${defaultLocale}${pathname === '/' ? '' : pathname}${search}`, request.url);
  return NextResponse.redirect(target);
}

export const config = {
  matcher: ['/((?!_next|api|uploads|images|favicon.ico|.*\\..*).*)']
};
