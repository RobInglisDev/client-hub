import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Pages anyone may open without signing in. Everything else needs a Client Hub member. */
const PUBLIC_PATHS = ["/login", "/no-access"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Refreshes the sign-in on each request and keeps everyone but members out. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Never open the app unprotected because a setting is missing.
  if (!url || !key) {
    return new NextResponse("Client Hub is not set up yet.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Nothing may run between creating the client and getClaims(): it refreshes the session.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  let refusal: NextResponse | null = null;
  if (!isPublic(pathname)) {
    if (!signedIn) {
      const to = request.nextUrl.clone();
      to.pathname = "/login";
      to.search = `?next=${encodeURIComponent(pathname + search)}`;
      refusal = NextResponse.redirect(to);
    } else {
      const { data: member } = await supabase.schema("clienthub").rpc("is_member");
      if (member !== true) {
        const to = request.nextUrl.clone();
        to.pathname = "/no-access";
        to.search = "";
        refusal = NextResponse.redirect(to);
      }
    }
  }
  if (refusal) {
    response.cookies.getAll().forEach((cookie) => refusal.cookies.set(cookie));
    refusal.headers.set("Cache-Control", "private, no-store");
    return refusal;
  }

  // Signed-in pages hold private data: tell every cache not to keep them.
  if (signedIn) response.headers.set("Cache-Control", "private, no-store");
  return response;
}
