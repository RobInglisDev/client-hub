import type * as React from "react";
import Link from "next/link";
import type { BadgeTone } from "@/lib/data";
import { cn } from "@/lib/utils";

const TONES: Record<BadgeTone, string> = {
  success: "bg-success-bg text-success-fg",
  warning: "bg-warning-bg text-warning-fg",
  danger: "bg-danger-bg text-danger-fg",
  neutral: "bg-neutral-bg text-neutral-fg",
  info: "bg-info-bg text-info-fg",
};

export function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section className={cn("rounded-card border bg-card shadow-card", className)} {...props} />
  );
}

export function CardHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
      <h2 className="text-[15px] font-bold">{title}</h2>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Wraps a data table. Tables show from tablet width up; phones get a MobileList instead. */
export function TableScroll({ children }: { children: React.ReactNode }) {
  return <div className="relative hidden overflow-x-auto md:block">{children}</div>;
}

/** Phone version of a table: one card per record, stacked, no sideways scrolling. */
export function MobileList({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="divide-y md:hidden">
      {children}
    </ul>
  );
}

export type MobileField = { label: string; value: React.ReactNode; wide?: boolean };

/** One record on a phone. Tapping anywhere on it opens the record (href or onOpen). */
export function MobileCard({
  title,
  subtitle,
  badge,
  menu,
  fields = [],
  href,
  onOpen,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  menu?: React.ReactNode;
  fields?: MobileField[];
  href?: string;
  onOpen?: () => void;
}) {
  const titleClass =
    "rounded text-left text-[15px] font-semibold text-foreground outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-2 focus-visible:ring-primary";
  return (
    <li className="relative px-4 py-3.5 transition-colors active:bg-muted/60">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {href ? (
            <Link href={href} className={titleClass}>
              {title}
            </Link>
          ) : onOpen ? (
            <button type="button" onClick={onOpen} className={titleClass}>
              {title}
            </button>
          ) : (
            <p className="text-[15px] font-semibold">{title}</p>
          )}
          {subtitle && <p className="mt-0.5 truncate text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {badge && <div className="shrink-0 pt-0.5">{badge}</div>}
        {menu && <div className="relative z-10 -my-2 -mr-2 shrink-0">{menu}</div>}
      </div>
      {fields.length > 0 && (
        <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm [&_a]:relative [&_a]:z-10">
          {fields.map((f) => (
            <div key={f.label} className={f.wide ? "col-span-2 min-w-0" : "min-w-0"}>
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className="truncate font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}

export const th =
  "bg-muted px-4 py-2.5 text-left text-xs font-semibold whitespace-nowrap text-muted-foreground border-b sm:px-5";
export const td = "px-4 py-3 text-sm text-muted-foreground border-b whitespace-nowrap sm:px-5";
export const tdStrong =
  "px-4 py-3 text-sm font-semibold text-foreground border-b whitespace-nowrap sm:px-5";

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const BUTTON_BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60";

const BUTTON_VARIANTS = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "border bg-card text-foreground hover:bg-muted",
  danger: "bg-danger-fg text-primary-foreground hover:opacity-90",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
};

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;

/** Class names for a button or a link that looks like one. */
export function buttonClass(variant: ButtonVariant = "primary", className?: string) {
  return cn(BUTTON_BASE, BUTTON_VARIANTS[variant], className);
}

export const inputClass =
  "block w-full min-h-11 rounded-lg border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-danger-fg";
