import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import { Badge } from "@/components/ui";
import { invoiceText, placeholderBusiness } from "@/lib/business";
import { INVOICE_STATUSES, getBusinessProfile, getInvoiceDetail } from "@/lib/data";
import { formatRand } from "@/lib/format";
import { cn } from "@/lib/utils";
import { safeBack } from "@/lib/nav";
import { InvoiceActions } from "./invoice-actions";

const serif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-source-serif",
});
const sans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-source-sans",
});

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
/** A database date (YYYY-MM-DD) shown as 22 December 2026. */
function formatLongDate(value: string | null) {
  return value ? longDate.format(new Date(`${value}T00:00:00Z`)) : "";
}

const heading = "font-doc-serif text-[17px] font-semibold";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const detail = await getInvoiceDetail(id);
  return { title: detail ? detail.invoice.invoice_number : "Invoice not found" };
}

export default async function InvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ back?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const back = safeBack(query.back);
  const [detail, profile] = await Promise.all([getInvoiceDetail(id), getBusinessProfile()]);
  if (!detail) notFound();
  const business = profile ?? placeholderBusiness;
  const bank = [
    { label: "Bank", value: business.bank_name },
    { label: "Account name", value: business.account_name },
    { label: "Account number", value: business.account_number },
    { label: "Branch code", value: business.branch_code },
  ];
  const { invoice, lines, client, project } = detail;
  const status = INVOICE_STATUSES[invoice.display_status];

  return (
    <>
      <InvoiceActions id={invoice.id} paid={invoice.display_status === "paid"} back={back} />

      <article
        className={cn(
          serif.variable,
          sans.variable,
          "invoice-doc flex flex-col rounded-card border bg-card px-5 py-7 font-doc-sans text-[15px] leading-normal text-foreground tabular-nums shadow-card sm:px-12 sm:py-12 lg:px-16",
          "print:min-h-[262mm] print:rounded-none print:border-0 print:p-0 print:shadow-none",
        )}
      >
        <header className="flex flex-col gap-3 border-b-[3px] border-double border-foreground pb-5 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end print:justify-between">
          <p className="font-doc-serif text-[34px] leading-none font-semibold tracking-[-0.015em] sm:text-[42px] print:text-[42px]">
            {business.name}
          </p>
          <div className="text-[13px] text-muted-foreground sm:text-right print:text-right">
            {business.address && <p>{business.address}</p>}
            {(business.phone || business.email) && (
              <p>{[business.phone, business.email].filter(Boolean).join("  |  ")}</p>
            )}
          </div>
        </header>

        <section className="flex flex-col-reverse gap-8 py-8 sm:flex-row sm:justify-between sm:gap-10 sm:pt-9 print:flex-row print:justify-between print:gap-10">
          <div className="sm:max-w-[300px] print:max-w-[300px]">
            <h2 className={cn(heading, "mb-2")}>Billed to</h2>
            {client ? (
              <>
                <p className="font-semibold">{client.company_name}</p>
                {client.contact_name && <p>Attention: {client.contact_name}</p>}
                {client.billing_address && (
                  <p className="whitespace-pre-line">{client.billing_address}</p>
                )}
                {client.email && <p className="break-all">{client.email}</p>}
              </>
            ) : (
              <p className="text-muted-foreground">Client not found</p>
            )}
          </div>
          <div className="sm:w-[290px] print:w-[290px]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h1 className="font-doc-serif text-[32px] leading-tight font-normal sm:-mt-1.5">
                Invoice
              </h1>
              <span className="print:hidden">
                <Badge tone={status.badge}>{status.label}</Badge>
              </span>
            </div>
            <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Invoice number</dt>
              <dd className="text-right font-semibold">{invoice.invoice_number}</dd>
              <dt className="text-muted-foreground">Date of issue</dt>
              <dd className="text-right font-semibold">{formatLongDate(invoice.issue_date)}</dd>
              <dt className="text-muted-foreground">Payment due</dt>
              <dd className="text-right font-semibold">{formatLongDate(invoice.due_date)}</dd>
              {invoice.client_reference && (
                <>
                  <dt className="text-muted-foreground">Your reference</dt>
                  <dd className="text-right font-semibold break-all">{invoice.client_reference}</dd>
                </>
              )}
              {invoice.paid_date && (
                <>
                  <dt className="text-muted-foreground">Paid on</dt>
                  <dd className="text-right font-semibold">{formatLongDate(invoice.paid_date)}</dd>
                </>
              )}
            </dl>
          </div>
        </section>

        {project && <p className="pb-3.5 font-doc-serif text-[19px]">{project.name}</p>}

        <ul
          aria-label="Invoice lines"
          className="divide-y divide-rule-soft border-y border-t-foreground border-b-rule-soft sm:hidden print:hidden"
        >
          {lines.map((l) => (
            <li key={l.id} className="py-3.5">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-semibold">{l.description}</p>
                <p className="font-semibold whitespace-nowrap">{formatRand(l.amount)}</p>
              </div>
              {l.detail && <p className="text-[13px] text-muted-foreground">{l.detail}</p>}
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {l.quantity} × {formatRand(l.unit_price)}
              </p>
            </li>
          ))}
        </ul>

        <table className="hidden w-full text-sm leading-snug sm:table print:table">
          <thead>
            <tr className="text-[13px]">
              <th
                scope="col"
                className="w-[52%] border-y border-foreground py-2.5 text-left font-semibold"
              >
                Description
              </th>
              <th
                scope="col"
                className="w-[8%] border-y border-foreground py-2.5 text-right font-semibold"
              >
                Qty
              </th>
              <th
                scope="col"
                className="w-[19%] border-y border-foreground py-2.5 text-right font-semibold"
              >
                Unit price
              </th>
              <th
                scope="col"
                className="w-[21%] border-y border-foreground py-2.5 text-right font-semibold"
              >
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="text-[15px]">
            {lines.map((l) => (
              <tr key={l.id} className="border-b border-rule-soft align-top">
                <th scope="row" className="py-3.5 pr-4 text-left font-normal">
                  <span className="block font-semibold">{l.description}</span>
                  {l.detail && (
                    <span className="block text-[13px] text-muted-foreground">{l.detail}</span>
                  )}
                </th>
                <td className="py-3.5 text-right whitespace-nowrap">{l.quantity}</td>
                <td className="py-3.5 text-right whitespace-nowrap">{formatRand(l.unit_price)}</td>
                <td className="py-3.5 text-right font-semibold whitespace-nowrap">
                  {formatRand(l.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="keep-whole flex grow flex-col">
          <div className="flex justify-end pt-4">
            <div className="w-full sm:w-[330px] print:w-[330px]">
              {invoice.deduction_amount > 0 && (
                <dl className="pb-2 text-sm">
                  <div className="flex justify-between gap-4 py-1">
                    <dt>Subtotal</dt>
                    <dd className="font-semibold whitespace-nowrap">
                      {formatRand(invoice.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-rule-soft py-1 pb-2">
                    <dt>
                      Less {invoice.deduction_label}
                      {invoice.deduction_kind === "percent" &&
                        ` (${Number(invoice.deduction_value)}%)`}
                    </dt>
                    <dd className="font-semibold whitespace-nowrap">
                      - {formatRand(invoice.deduction_amount)}
                    </dd>
                  </div>
                </dl>
              )}
              <div className="flex items-baseline justify-between gap-4 border-b-[3px] border-double border-foreground pt-1 pb-2.5">
                <span className="font-doc-serif text-lg font-semibold">Total due</span>
                <span className="font-doc-serif text-[24px] leading-tight font-semibold sm:text-[27px] print:text-[27px]">
                  {formatRand(invoice.total)}
                </span>
              </div>
              <p className="pt-2 text-right text-[13px] text-muted-foreground">
                South African Rand. No VAT charged.
              </p>
            </div>
          </div>

          {invoice.notes && (
            <div className="pt-6">
              <h2 className={cn(heading, "mb-1")}>Notes</h2>
              <p className="text-sm whitespace-pre-line">{invoice.notes}</p>
            </div>
          )}

          <section className="mt-auto flex flex-col gap-7 pt-10 sm:flex-row sm:justify-between sm:gap-12 print:flex-row print:justify-between print:gap-12">
            <div className="sm:w-[300px] print:w-[300px]">
              <h2 className={cn(heading, "mb-2")}>Payment by EFT</h2>
              <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-1 text-sm">
                {bank
                  .filter((b) => b.value)
                  .map((b) => (
                    <div key={b.label} className="contents">
                      <dt className="text-muted-foreground">{b.label}</dt>
                      <dd>{b.value}</dd>
                    </div>
                  ))}
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-semibold">{invoice.invoice_number}</dd>
              </dl>
            </div>
            <div className="sm:w-[300px] print:w-[300px]">
              <h2 className={cn(heading, "mb-2")}>Terms</h2>
              <p className="text-sm">
                Payment is due in full by {formatLongDate(invoice.due_date)}. Please use the invoice
                number as your reference.
              </p>
              {invoiceText.fraudNote && (
                <p className="pt-2 text-[13px] text-muted-foreground">{invoiceText.fraudNote}</p>
              )}
            </div>
          </section>

          <footer className="mt-8 flex justify-between gap-4 border-t border-foreground pt-3 text-[13px] text-muted-foreground">
            <span>{invoiceText.thanks}</span>
            <span>{invoice.invoice_number}</span>
          </footer>
        </div>
      </article>
    </>
  );
}
