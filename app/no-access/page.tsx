import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { siteName } from "@/lib/site";
import { signOut } from "../login/actions";

export const metadata: Metadata = { title: "No access" };

export default async function NoAccessPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 py-10">
      <h1 className="text-2xl font-bold">Not switched on yet</h1>
      <p className="text-sm">
        You are signed in as <strong className="break-all">{user.email}</strong>, but this login
        doesn&apos;t have access to {siteName} yet. Ask the administrator to link it, then sign in
        again.
      </p>
      <form action={signOut}>
        <button type="submit" className={buttonClass("secondary")}>
          Sign out
        </button>
      </form>
    </div>
  );
}
