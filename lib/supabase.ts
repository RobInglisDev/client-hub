import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase client for the clienthub schema in the shared rob-internal project.
 * The publishable key is safe to expose; row-level security protects the data.
 */
export function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase is not configured. See .env.example.");
  }
  return createClient(url, key, {
    db: { schema: "clienthub" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
