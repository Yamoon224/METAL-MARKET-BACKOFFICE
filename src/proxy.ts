import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_TOKEN_COOKIE } from '@/lib/adminSession'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = request.cookies.has(ADMIN_TOKEN_COOKIE)

  // The login form is served at the site root; /login only exists to keep old links working.
  if (pathname === '/') {
    if (hasSession) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    return NextResponse.next()
  }

  if (pathname === '/login') {
    return NextResponse.redirect(new URL(hasSession ? '/dashboard' : '/', request.url))
  }

  if (!hasSession) {
    const loginUrl = new URL('/', request.url)
    loginUrl.searchParams.set('next', pathname)

    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  // Only guards pages - API routes under /api/* authenticate themselves
  // (they read the cookie directly and return a JSON 401 when absent),
  // so a fetch() call never gets redirected into an HTML login page.
  // Public images (e.g. the login hero) must load before signing in.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|webp|svg|ico)$).*)'],
}
