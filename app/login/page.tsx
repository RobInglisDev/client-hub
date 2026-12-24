import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser, isMember } from "@/lib/auth";
import { safeBack } from "@/lib/nav";
import { siteName } from "@/lib/site";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; signedout?: string; confirmed?: string }>;
}) {
  const params = await searchParams;
  const next = safeBack(params.next) ?? "/";
  if ((await getUser()) && (await isMember())) redirect(next);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-10">
      <div>
        <p className="text-sm font-semibold text-primary">{siteName}</p>
        <h1 className="mt-1 text-2xl font-bold">Sign in</h1>
      </div>
      {params.confirmed && (
        <p role="status" className="rounded-lg bg-muted px-3 py-2 text-sm">
          Your email is confirmed. Sign in below once your access is switched on.
        </p>
      )}
      {params.signedout && (
        <p role="status" className="rounded-lg bg-muted px-3 py-2 text-sm">
          You have signed out.
        </p>
      )}
      <section className="rounded-card border bg-card p-5 shadow-card">
        <LoginForm next={next} />
      </section>
      <p className="text-sm text-muted-foreground">
        Only people added to {siteName} can see anything inside. Forgotten your password? Ask the
        administrator to reset it.
      </p>
    </div>
  );
}
