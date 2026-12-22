"use client";

import { useEffect, useId, useRef } from "react";
import type * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A panel that slides in from the right (full width on a phone).
 * Built on the native <dialog>, so focus stays inside and Escape closes it.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // The browser also fires "close" when this panel is closed because another one opened.
      // Only report it while the panel is meant to be open, so it can't shut the new one.
      onClose={() => {
        if (open) onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the dimmed backdrop (the dialog element itself) closes the panel.
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={titleId}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-full bg-card p-0 text-foreground shadow-hero",
        "backdrop:bg-foreground/40 open:flex open:flex-col",
        "motion-safe:open:animate-[sheet-in_200ms_ease-out]",
        wide ? "sm:max-w-xl" : "sm:max-w-md",
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          {description && <div className="mt-1 text-sm text-muted-foreground">{description}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="size-5" aria-hidden="true" />
          <span className="sr-only">Close</span>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
      {footer && <div className="border-t px-5 py-4">{footer}</div>}
    </dialog>
  );
}
