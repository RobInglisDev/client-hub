import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { MobileNav, SidebarNav } from "@/components/nav";
import { LogOut } from "lucide-react";
import { isMember } from "@/lib/auth";
import { siteName } from "@/lib/site";
import { signOut } from "./login/actions";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: siteName, template: `%s · ${siteName}` },
  description: "Clients, projects, invoices and a dashboard for Rob's business.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c1c1e",
};

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-[9px] bg-primary text-[15px] font-bold text-primary-foreground"
      >
        C
      </span>
      <span className="text-base font-bold text-hero-foreground">{siteName}</span>
    </div>
  );
}

function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-sidebar-foreground outline-none hover:bg-sidebar-muted hover:text-hero-foreground focus-visible:ring-2 focus-visible:ring-primary ${className ?? ""}`}
      >
        <LogOut className="size-4" aria-hidden="true" />
        Sign out
      </button>
    </form>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Navigation only for members; the login and no-access pages show on their own.
  const member = await isMember().catch(() => false);
  return (
    <html lang="en-ZA" className={manrope.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased print:bg-card">
        <a
          href="#main"
          className="sr-only print:hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        {member ? (
          <div className="flex min-h-dvh flex-col md:flex-row">
            <aside className="hidden w-60 shrink-0 flex-col gap-6 bg-sidebar px-3.5 py-6 md:flex print:!hidden">
              <div className="px-2">
                <Brand />
              </div>
              <SidebarNav />
              <div className="mt-auto">
                <SignOutButton />
              </div>
            </aside>
            <header className="sticky top-0 z-10 flex flex-col gap-3 bg-sidebar px-4 pt-3 pb-2 md:hidden print:!hidden">
              <div className="flex items-center justify-between gap-2">
                <Brand />
                <SignOutButton className="-mr-2" />
              </div>
              <MobileNav />
            </header>
            <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-8 md:py-8 print:p-0">
              <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
            </main>
          </div>
        ) : (
          <main id="main" className="min-h-dvh px-4 py-6 sm:px-6">
            {children}
          </main>
        )}
      </body>
    </html>
  );
}
