"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type NoticeValue = { text: string; tone: "ok" | "error" } | null;

/** Holds a short message that clears itself after a few seconds. */
export function useNotice() {
  const [notice, setNotice] = useState<NoticeValue>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);
  return [notice, setNotice] as const;
}

/** The green or red message strip under a page title. */
export function Notice({ notice, onDismiss }: { notice: NoticeValue; onDismiss: () => void }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {notice && (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium",
            notice.tone === "ok" ? "bg-success-bg text-success-fg" : "bg-danger-bg text-danger-fg",
          )}
        >
          {notice.text}
          <button
            type="button"
            onClick={onDismiss}
            className="-my-1 -mr-2 rounded p-1 opacity-70 hover:opacity-100"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Dismiss</span>
          </button>
        </p>
      )}
    </div>
  );
}
