"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/supabase";
import { safeBack } from "@/lib/nav";

export type LoginState = { message: string; tone: "error" | "info" } | null;

function read(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password: String(formData.get("password") ?? ""),
    next: safeBack(String(formData.get("next") ?? "")) ?? "/",
  };
}

/** Sign in with email and password. The proxy and database then decide if this login is a member. */
export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const { email, password, next } = read(formData);
  if (!email || !password) return { tone: "error", message: "Enter your email and password." };
  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message))
      return {
        tone: "error",
        message: "Please confirm your email first, using the link Supabase emailed you.",
      };
    return { tone: "error", message: "That email and password don't match. Please try again." };
  }
  const { data: member } = await supabase.schema("clienthub").rpc("is_member");
  redirect(member === true ? next : "/no-access");
}

/**
 * First time only: create a login with a password. A new login has no access until it is
 * linked to the Client Hub members list (see README), so creating one opens nothing by itself.
 */
export async function createLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const { email, password } = read(formData);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { tone: "error", message: "Enter a valid email address." };
  if (password.length < 10)
    return { tone: "error", message: "Use a password of at least 10 characters." };
  const supabase = await authClient();
  // The confirmation email links back here. This address must be in Supabase's Redirect URLs list,
  // otherwise Supabase falls back to the project's Site URL (shared with other apps).
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/login?confirmed=1` },
  });
  if (error) {
    console.error("Could not create login:", error.message);
    return { tone: "error", message: "Could not create the login. Please try again." };
  }
  if (data.session) await supabase.auth.signOut();
  return {
    tone: "info",
    message:
      "Login created. If an email arrives asking you to confirm it, tap the link (it may open another page; that's fine). Your access is switched on once it's linked to Client Hub, then sign in here.",
  };
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?signedout=1");
}
