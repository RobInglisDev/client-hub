import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { MobileNav, SidebarNav } from "@/components/nav";
import { siteName } from "@/lib/site";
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" className={manrope.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased print:bg-card">
        <a
          href="#main"
          className="sr-only print:hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <div className="flex min-h-dvh flex-col md:flex-row">
          <aside className="hidden w-60 shrink-0 flex-col gap-6 bg-sidebar px-3.5 py-6 md:flex print:!hidden">
            <div className="px-2">
              <Brand />
            </div>
            <SidebarNav />
            <p className="mt-auto px-3 text-xs text-sidebar-foreground/70">
              First build · sample data
            </p>
          </aside>
          <header className="sticky top-0 z-10 flex flex-col gap-3 bg-sidebar px-4 pt-3 pb-2 md:hidden print:!hidden">
            <Brand />
            <MobileNav />
          </header>
          <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-8 md:py-8 print:p-0">
            <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}
