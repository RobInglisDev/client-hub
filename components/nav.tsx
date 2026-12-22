"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppWindow, FileText, FolderKanban, LayoutDashboard, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV_ITEMS: {
  href: string;
  label: string;
  short?: string;
  icon: typeof Users;
}[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/applications", label: "Applications", short: "Apps", icon: AppWindow },
  { href: "/invoices", label: "Invoices", icon: FileText },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Left sidebar links (desktop). */
export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary",
              active
                ? "bg-primary font-semibold text-primary-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-muted hover:text-hero-foreground",
            )}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Compact links for phones (the hamburger menu comes in the mobile section). */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="grid grid-cols-5 gap-1">
      {NAV_ITEMS.map(({ href, label, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary",
              active
                ? "bg-primary text-primary-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-muted",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {short ? (
              <>
                <span aria-hidden="true">{short}</span>
                <span className="sr-only">{label}</span>
              </>
            ) : (
              label
            )}
          </Link>
        );
      })}
    </nav>
  );
}
