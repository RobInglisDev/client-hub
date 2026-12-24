import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** The project's address and public key. Missing settings keep the app closed, never open. */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. See .env.example.");
  return { url, key };
}

/**
 * Supabase client for the clienthub schema, acting AS the signed-in person, so the database's
 * row-level security decides what they can read and change (Client Hub members only).
 * The rob-internal project is shared with other apps: being signed in is not enough on its own.
 */
export async function db() {
  return (await authClient()).schema("clienthub");
}

/** The same signed-in client, for sign-in and sign-out calls. */
export async function authClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot set cookies; the proxy refreshes the session instead.
        }
      },
    },
  });
}
