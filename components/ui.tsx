import type * as React from "react";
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

/** Wraps a data table so wide tables scroll sideways inside their card on a phone. */
export function TableScroll({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export const th =
  "bg-muted px-4 py-2.5 text-left text-xs font-semibold whitespace-nowrap text-muted-foreground border-b sm:px-5";
export const td = "px-4 py-3 text-sm text-muted-foreground border-b whitespace-nowrap sm:px-5";
export const tdStrong =
  "px-4 py-3 text-sm font-semibold text-foreground border-b whitespace-nowrap sm:px-5";

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
