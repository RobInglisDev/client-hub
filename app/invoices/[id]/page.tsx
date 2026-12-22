import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import { business } from "@/lib/business";
import { INVOICE_STATUSES, getInvoiceDetail } from "@/lib/data";
import { formatDate, formatRand } from "@/lib/format";
import { safeBack } from "@/lib/nav";
import { InvoiceActions } from "./invoice-actions";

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
  const detail = await getInvoiceDetail(id);
  if (!detail) notFound();
  const { invoice, lines, client, project } = detail;
  const status = INVOICE_STATUSES[invoice.display_status];

  return (
    <>
      <InvoiceActions id={invoice.id} paid={invoice.display_status === "paid"} back={back} />

      <article className="rounded-card border bg-card p-6 shadow-card sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-col gap-6 border-b pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xl font-bold">{business.name}</p>
            <div className="mt-2 space-y-0.5 text-sm text-muted-foreground">
              {business.address.filter(Boolean).map((line) => (
                <p key={line}>{line}</p>
              ))}
              {business.email && <p>{business.email}</p>}
              {business.phone && <p>{business.phone}</p>}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-3xl font-bold tracking-tight text-primary">Invoice</p>
            <p className="mt-1 text-lg font-semibold">{invoice.invoice_number}</p>
            <div className="mt-2 print:hidden">
              <Badge tone={status.badge}>{status.label}</Badge>
            </div>
          </div>
        </header>

        <section className="grid gap-6 border-b py-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Bill to
            </h2>
            {client ? (
              <div className="mt-2 space-y-0.5 text-sm">
                <p className="font-semibold">{client.company_name}</p>
                <p>{client.contact_name}</p>
                <p className="text-muted-foreground">{client.email}</p>
                {client.phone && <p className="text-muted-foreground">{client.phone}</p>}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Client not found</p>
            )}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm sm:justify-self-end">
            <dt className="text-muted-foreground">Issue date</dt>
            <dd className="font-medium sm:text-right">{formatDate(invoice.issue_date)}</dd>
            <dt className="text-muted-foreground">Due date</dt>
            <dd className="font-medium sm:text-right">{formatDate(invoice.due_date)}</dd>
            {invoice.paid_date && (
              <>
                <dt className="text-muted-foreground">Paid on</dt>
                <dd className="font-medium sm:text-right">{formatDate(invoice.paid_date)}</dd>
              </>
            )}
            {project && (
              <>
                <dt className="text-muted-foreground">Project</dt>
                <dd className="font-medium sm:text-right">{project.name}</dd>
              </>
            )}
          </dl>
        </section>

        <ul aria-label="Invoice lines" className="mt-6 divide-y border-y sm:hidden print:hidden">
          {lines.map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{l.description}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {l.quantity} × {formatRand(l.unit_price)}
                </p>
              </div>
              <p className="font-semibold whitespace-nowrap">{formatRand(l.amount)}</p>
            </li>
          ))}
        </ul>

        <div className="hidden sm:block print:block">
          <table className="mt-6 w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Description
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  Qty
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  Unit price
                </th>
                <th scope="col" className="py-2 pl-3 text-right font-semibold">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id} className="border-b">
                  <td className="py-3 pr-3">{l.description}</td>
                  <td className="px-3 py-3 text-right">{l.quantity}</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    {formatRand(l.unit_price)}
                  </td>
                  <td className="py-3 pl-3 text-right font-semibold whitespace-nowrap">
                    {formatRand(l.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs">
            <div className="flex justify-between border-t-2 border-foreground pt-3 text-lg font-bold">
              <span>Total due</span>
              <span>{formatRand(invoice.total)}</span>
            </div>
            <p className="mt-1 text-right text-xs text-muted-foreground">
              Amounts in South African Rand. No VAT charged.
            </p>
          </div>
        </div>

        {(invoice.notes || business.bank.some(Boolean)) && (
          <footer className="mt-10 grid gap-6 border-t pt-6 text-sm sm:grid-cols-2">
            {business.bank.some(Boolean) && (
              <div>
                <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  How to pay
                </h2>
                <div className="mt-2 space-y-0.5">
                  {business.bank.filter(Boolean).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  {business.paymentNote && (
                    <p className="pt-2 text-muted-foreground">{business.paymentNote}</p>
                  )}
                </div>
              </div>
            )}
            {invoice.notes && (
              <div>
                <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Notes
                </h2>
                <p className="mt-2 whitespace-pre-line">{invoice.notes}</p>
              </div>
            )}
          </footer>
        )}
      </article>
    </>
  );
}
