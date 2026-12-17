import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Supabase's session cookies (one, or split into .0 / .1 when large).
const AUTH_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

/** Supabase is busy or unreachable — not the same as "signed out". */
function isBusy(error: { status?: number; name?: string } | null): boolean {
  if (!error) return false;
  return error.status === 429 || (error.status ?? 0) >= 500 || error.name === "AuthRetryableFetchError";
}

function busyPage() {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One moment</title></head>
<body style="font-family:system-ui,sans-serif;background:#fffdf8;color:#2b1a10;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px">
<div style="max-width:420px;text-align:center"><h1 style="font-size:20px">Too many sign-in requests right now</h1>
<p style="color:#6b5a4c">The sign-in service is asking us to slow down. You're still signed in — wait a minute, then reload this page.</p>
<p><a href="" style="color:#a88930;font-weight:600">Reload</a></p></div></body></html>`,
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "60" } }
  );
}

/**
 * Runs before every page.
 * - Signed-in visitors: refreshes the session once and saves the new cookies,
 *   or clears them when the session is gone. Without this, each part of a
 *   page tried to refresh an expired or dead session on its own, again on
 *   every page load, until Supabase's rate limit stopped all sign-ins.
 * - Admin and Front Desk: only signed-in staff with the right role.
 */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const portal = path.startsWith("/admin") || path.startsWith("/frontdesk");
  const hasSession = request.cookies.getAll().some((c) => AUTH_COOKIE.test(c.name));

  // Visitors who aren't signed in: nothing to refresh.
  if (!hasSession) {
    return portal ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  if (!portal) {
    // Refreshes an expired session (or clears a dead one) and checks it.
    await supabase.auth.getClaims();
    return response;
  }

  const { data: userData, error } = await supabase.auth.getUser();
  if (isBusy(error)) return busyPage();
  const user = userData.user;

  if (!user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role;

  if (path.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (
    path.startsWith("/frontdesk") &&
    !["front_desk", "specialist", "admin"].includes(role ?? "")
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // Every page, but not API routes, sign-in callbacks (they set their own
    // cookies), Next.js files or static files.
    "/((?!api/|auth/|_next/|favicon.ico|icon.png|apple-icon.png|sw.js|manifest.webmanifest|robots.txt|sitemap.xml|images/|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|mp4|webm|woff2?|ttf|txt|xml|js|css)$).*)",
  ],
};
