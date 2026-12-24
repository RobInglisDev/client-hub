import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { authClient } from "@/lib/supabase";

export type SessionUser = { id: string; email: string | null };

/** The signed-in login from verified token claims, or null. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await authClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null };
});

/** Whether the signed-in login is an active Client Hub member (checked by the database). */
export const isMember = cache(async (): Promise<boolean> => {
  if (!(await getUser())) return false;
  const supabase = await authClient();
  const { data, error } = await supabase.schema("clienthub").rpc("is_member");
  if (error) throw new Error("Could not check Client Hub access. Please try again.");
  return data === true;
});

/**
 * Put this at the top of every Server Action. Pages are guarded by the proxy, but an action can be
 * called directly, so it checks again. The database checks a third time (row-level security).
 */
export async function requireMember() {
  if (!(await getUser())) redirect("/login");
  if (!(await isMember())) redirect("/no-access");
}
