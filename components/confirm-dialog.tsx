"use client";

import { useEffect, useRef, useTransition } from "react";
import type * as React from "react";
import { buttonClass } from "@/components/ui";

/** A small "are you sure?" box for actions that can't be undone. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  pendingLabel = "Working…",
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: React.ReactNode;
  body: React.ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card bg-card p-5 text-foreground shadow-hero backdrop:bg-foreground/40 motion-safe:open:animate-[pop-in_150ms_ease-out]"
    >
      <h2 id="confirm-title" className="text-lg font-bold">
        {title}
      </h2>
      <div className="mt-2 text-sm text-muted-foreground">{body}</div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("secondary")} onClick={onClose} autoFocus>
          Cancel
        </button>
        <button
          type="button"
          className={buttonClass("danger")}
          disabled={pending}
          onClick={() => startTransition(onConfirm)}
        >
          {pending ? pendingLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
