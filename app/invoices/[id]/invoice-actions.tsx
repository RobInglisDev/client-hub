"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ArrowLeft, CheckCircle2, Pencil, Printer, RotateCcw } from "lucide-react";
import { Notice, useNotice } from "@/components/notice";
import { buttonClass } from "@/components/ui";
import { href } from "@/lib/nav";
import { setInvoicePaid } from "../actions";

/** The buttons above an invoice. Hidden when printing. */
export function InvoiceActions({
  id,
  paid,
  back,
}: {
  id: string;
  paid: boolean;
  /** The screen this invoice was opened from, if not the invoice list. */
  back?: string;
}) {
  const self = href(`/invoices/${id}`, { back });
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useNotice();

  return (
    <div className="flex flex-col gap-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={back ?? "/invoices"} className={buttonClass("ghost", "-ml-3")}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          {back ? "Back" : "All invoices"}
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            href={href("/invoices", { edit: id, back: self })}
            className={buttonClass("secondary")}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit
          </Link>
          <button
            type="button"
            className={buttonClass("secondary")}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await setInvoicePaid(id, !paid);
                setNotice({ text: r.message, tone: r.ok ? "ok" : "error" });
              })
            }
          >
            {paid ? (
              <RotateCcw className="size-4" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-4" aria-hidden="true" />
            )}
            {paid ? "Mark as unpaid" : "Mark as paid"}
          </button>
          <button type="button" className={buttonClass()} onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden="true" />
            Print or save as PDF
          </button>
        </div>
      </div>
      <Notice notice={notice} onDismiss={() => setNotice(null)} />
    </div>
  );
}
