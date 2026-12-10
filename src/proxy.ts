import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/crypto';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname.startsWith('/super-admin')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login?next=/super-admin', request.url));
    }
    if (session.role !== 'super_admin') {
      return NextResponse.redirect(new URL('/?error=forbidden', request.url));
    }
  }

  if (pathname.startsWith('/admin') || pathname.startsWith('/owner')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login?next=/admin', request.url));
    }
    if (session.role !== 'admin' && session.role !== 'super_admin') {
      return NextResponse.redirect(new URL('/?error=forbidden', request.url));
    }
  }

  if (pathname.startsWith('/account')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login?next=/account', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/super-admin/:path*', '/admin/:path*', '/owner/:path*', '/account/:path*'],
};
