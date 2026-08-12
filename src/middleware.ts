import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { generateCorrelationId } from '@/lib/utils/correlation';

/**
 * Next.js middleware.
 *
 * Responsibilities:
 * 1. Inject correlation ID into every request (x-correlation-id header)
 * 2. Refresh Supabase auth session cookies (required by @supabase/ssr)
 * 3. Redirect unauthenticated users to /login
 * 4. Redirect authenticated users away from /login to /
 *
 * Per SYSTEM_ARCHITECTURE.md §6 — Authentication flow.
 */
export async function middleware(request: NextRequest) {
  const correlationId = generateCorrelationId();

  // Create response to mutate headers
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Attach correlation ID to response header for observability
  supabaseResponse.headers.set('x-correlation-id', correlationId);

  // Create Supabase server client using the middleware cookie pattern
  const supabase = createServerClient(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>
        ) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          supabaseResponse.headers.set('x-correlation-id', correlationId);
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(
              name,
              value,
              options as Parameters<typeof supabaseResponse.cookies.set>[2]
            )
          );
        },
      },
    }
  );

  // Refresh session — IMPORTANT: do not write auth logic between here and getUser()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAuthPage = pathname.startsWith('/login');
  const isApiRoute = pathname.startsWith('/api/');
  const isPublicAsset = pathname.startsWith('/_next/') || pathname === '/favicon.ico';

  // Skip middleware logic for assets and public API routes
  if (isPublicAsset) return supabaseResponse;
  if (isApiRoute && pathname === '/api/health') return supabaseResponse;

  // Redirect unauthenticated users to login
  if (!user && !isAuthPage) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('redirect', pathname);
    const redirectResponse = NextResponse.redirect(loginUrl);
    redirectResponse.headers.set('x-correlation-id', correlationId);
    return redirectResponse;
  }

  // Redirect authenticated users away from login page
  if (user && isAuthPage) {
    const redirectTo = request.nextUrl.searchParams.get('redirect') ?? '/';
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = redirectTo;
    homeUrl.search = '';
    const redirectResponse = NextResponse.redirect(homeUrl);
    redirectResponse.headers.set('x-correlation-id', correlationId);
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static files:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
