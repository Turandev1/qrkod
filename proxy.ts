import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookies";

// Keeps the Supabase session cookie fresh, because Server Components cannot write cookies.
// This is NOT the authorization layer: pages and actions check with lib/auth/session.ts.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        // On the request, so this render sees the new session; on the response, for the browser.
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Cache headers: a response that carries a session must not be cached and shared.
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  // Refreshes the session if the access token has expired.
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // Not for static files, the API routes, nor the public request page /s/<qr_token>.
  matcher: [
    "/((?!_next/static|_next/image|s/|api/|.*\\.(?:ico|png|jpg|jpeg|gif|svg|webp|css|js|map|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
