import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const CSRF_COOKIE = 'gv_csrf';

async function session(token: string | undefined) {
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { audience: 'gv' });
    return payload as { sub?: string; role?: string; mcp?: boolean };
  } catch {
    return null;
  }
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function toLogin(req: NextRequest, path: string) {
  const url = req.nextUrl.clone();
  url.pathname = '/connexion';
  url.search = `?next=${encodeURIComponent(path)}`;
  return NextResponse.redirect(url);
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  let res = NextResponse.next();
  const needsSession = pathname.startsWith('/admin') || pathname.startsWith('/compte');

  if (needsSession) {
    const s = await session(req.cookies.get('gv_session')?.value);
    if (!s?.sub) {
      res = toLogin(req, pathname + search);
    } else if (pathname.startsWith('/admin')) {
      if (s.role !== 'admin') {
        const url = req.nextUrl.clone();
        url.pathname = '/compte';
        url.search = '';
        res = NextResponse.redirect(url);
      } else if (s.mcp === true && pathname !== '/admin/mot-de-passe') {
        const url = req.nextUrl.clone();
        url.pathname = '/admin/mot-de-passe';
        url.search = '';
        res = NextResponse.redirect(url);
      }
    }
    res.headers.set('Cache-Control', 'no-store');
    if (pathname.startsWith('/admin')) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  // Jeton CSRF (double soumission) lisible par le JavaScript du site
  if (!req.cookies.get(CSRF_COOKIE)) {
    res.cookies.set(CSRF_COOKIE, randomToken(), {
      httpOnly: false, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:', path: '/', maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|api/webhooks|api/download|api/media).*)'],
};
