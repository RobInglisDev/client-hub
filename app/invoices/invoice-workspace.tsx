"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Eye, Pencil, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, errorProps } from "@/components/field";
import { Notice, useNotice } from "@/components/notice";
import { RowMenu, type RowMenuItem } from "@/components/row-menu";
import { Sheet } from "@/components/sheet";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  MobileCard,
  MobileList,
  TableScroll,
  buttonClass,
  inputClass,
  td,
  tdStrong,
  th,
} from "@/components/ui";
import {
  INVOICE_STATUSES,
  PAYMENT_TERMS_DAYS,
  addDays,
  todayISO,
  type DeductionKind,
  type Invoice,
  type InvoiceLine,
  type InvoiceStatus,
} from "@/lib/model";
import { formatDate, formatRand } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  deleteInvoice,
  saveInvoice,
  setInvoicePaid,
  type InvoiceLineInput,
  type InvoiceResult,
} from "./actions";

type ProjectOption = { id: string; name: string; client_id: string };
type ClientOption = { id: string; company_name: string };
export type InvoicePreset = { clientId?: string; projectId?: string };
export type InvoicePanel =
  { kind: "add"; preset?: InvoicePreset } | { kind: "edit"; id: string } | null;
type Panel = InvoicePanel;
type Filter = "all" | InvoiceStatus;

export function InvoiceWorkspace({
  invoices,
  lines,
  projects,
  clients,
  initialPanel = null,
  back,
}: {
  invoices: Invoice[];
  lines: InvoiceLine[];
  projects: ProjectOption[];
  clients: ClientOption[];
  initialPanel?: Panel;
  /** Where to go when the panel that was opened from a link is closed. */
  back?: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [panel, setPanel] = useState<Panel>(initialPanel);
  const [returnTo, setReturnTo] = useState(back);
  const [toDelete, setToDelete] = useState<Invoice | null>(null);
  const [notice, setNotice] = useNotice();
  const [, startTransition] = useTransition();
  const router = useRouter();

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const clientName = useMemo(() => new Map(clients.map((c) => [c.id, c.company_name])), [clients]);

  /** Close the panel, going back to the screen it was opened from, if any. */
  function closePanel() {
    setPanel(null);
    if (returnTo) {
      setReturnTo(undefined);
      router.push(returnTo);
    }
  }

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: invoices.length, pending: 0, overdue: 0, paid: 0 };
    for (const i of invoices) c[i.display_status] += 1;
    return c;
  }, [invoices]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((i) => {
      if (filter !== "all" && i.display_status !== filter) return false;
      if (!q) return true;
      const p = i.project_id ? projectById.get(i.project_id) : undefined;
      return [i.invoice_number, p?.name ?? "", clientName.get(i.client_id) ?? ""].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [invoices, query, filter, projectById, clientName]);

  const outstanding = invoices
    .filter((i) => i.display_status !== "paid")
    .reduce((t, i) => t + i.total, 0);

  function markPaid(i: Invoice, paid: boolean) {
    startTransition(async () => {
      const result = await setInvoicePaid(i.id, paid);
      setNotice({
        text: result.ok ? `${i.invoice_number}: ${result.message.toLowerCase()}` : result.message,
        tone: result.ok ? "ok" : "error",
      });
    });
  }

  function menuItems(i: Invoice): RowMenuItem[] {
    return [
      {
        label: "View and print",
        icon: Eye,
        onSelect: () => router.push(`/invoices/${i.id}`),
      },
      { label: "Edit", icon: Pencil, onSelect: () => setPanel({ kind: "edit", id: i.id }) },
      i.display_status === "paid"
        ? { label: "Mark as unpaid", icon: RotateCcw, onSelect: () => markPaid(i, false) }
        : { label: "Mark as paid", icon: CheckCircle2, onSelect: () => markPaid(i, true) },
      { label: "Delete", icon: Trash2, danger: true, onSelect: () => setToDelete(i) },
    ];
  }

  const editing = panel?.kind === "edit" ? invoices.find((i) => i.id === panel.id) : undefined;
  const filtering = query.trim() !== "" || filter !== "all";

  const addButton = (
    <button
      type="button"
      className={buttonClass()}
      onClick={() => setPanel({ kind: "add" })}
      disabled={clients.length === 0}
    >
      <Plus className="size-4" aria-hidden="true" />
      New invoice
    </button>
  );

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle={`${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"} · ${formatRand(outstanding)} outstanding`}
      >
        {addButton}
      </PageHeader>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <Card className="overflow-hidden">
        <CardHeader title="All invoices" />
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <label className="relative block sm:max-w-xs sm:flex-1">
            <span className="sr-only">Search invoices</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search number, client or project"
              className={cn(inputClass, "pl-9")}
            />
          </label>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
            {(["all", "pending", "overdue", "paid"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-9",
                  filter === f
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {f === "all" ? "All" : INVOICE_STATUSES[f].label}
                <span className="opacity-70">{counts[f]}</span>
              </button>
            ))}
          </div>
        </div>

        {invoices.length === 0 ? (
          <EmptyState
            title="No invoices yet"
            body={
              projects.length === 0
                ? "Add a client and a project first, then you can invoice it here."
                : "Create your first invoice from one of your projects."
            }
            action={projects.length > 0 ? addButton : undefined}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No invoices match"
            body="Try a different search or status."
            action={
              filtering ? (
                <button
                  type="button"
                  className={buttonClass("secondary")}
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  Clear search and filter
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <MobileList label="Invoices">
              {visible.map((i) => {
                const p = i.project_id ? projectById.get(i.project_id) : undefined;
                const status = INVOICE_STATUSES[i.display_status];
                return (
                  <MobileCard
                    key={i.id}
                    title={i.invoice_number}
                    subtitle={clientName.get(i.client_id) ?? "Unknown client"}
                    href={`/invoices/${i.id}`}
                    badge={<Badge tone={status.badge}>{status.label}</Badge>}
                    menu={<RowMenu label={i.invoice_number} items={menuItems(i)} />}
                    fields={[
                      { label: "Total", value: formatRand(i.total) },
                      { label: "Due", value: formatDate(i.due_date) },
                      { label: "Project", value: p?.name ?? "No project", wide: true },
                    ]}
                  />
                );
              })}
            </MobileList>
            <TableScroll>
              <table className="w-full border-separate border-spacing-0 [&_tbody_tr:last-child_td]:border-b-0 [&_tbody_tr:last-child_th]:border-b-0">
                <thead>
                  <tr>
                    <th scope="col" className={th}>
                      Invoice
                    </th>
                    <th scope="col" className={th}>
                      Client
                    </th>
                    <th scope="col" className={th}>
                      Project
                    </th>
                    <th scope="col" className={th}>
                      Issued
                    </th>
                    <th scope="col" className={th}>
                      Due
                    </th>
                    <th scope="col" className={`${th} text-right`}>
                      Total
                    </th>
                    <th scope="col" className={th}>
                      Status
                    </th>
                    <th scope="col" className={`${th} w-12`}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((i) => {
                    const p = i.project_id ? projectById.get(i.project_id) : undefined;
                    const status = INVOICE_STATUSES[i.display_status];
                    return (
                      <tr key={i.id} className="transition-colors hover:bg-muted/50">
                        <th scope="row" className={`${tdStrong} text-left`}>
                          <Link
                            href={`/invoices/${i.id}`}
                            className="rounded outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {i.invoice_number}
                          </Link>
                        </th>
                        <td className={td}>{clientName.get(i.client_id) ?? "Unknown"}</td>
                        <td className={td}>{p?.name ?? "No project"}</td>
                        <td className={td}>{formatDate(i.issue_date)}</td>
                        <td className={td}>{formatDate(i.due_date)}</td>
                        <td className={`${tdStrong} text-right`}>{formatRand(i.total)}</td>
                        <td className={td}>
                          <Badge tone={status.badge}>{status.label}</Badge>
                        </td>
                        <td className={`${td} py-1 text-right`}>
                          <RowMenu label={i.invoice_number} items={menuItems(i)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableScroll>
          </>
        )}
      </Card>

      <Sheet
        open={panel?.kind === "add" || (panel?.kind === "edit" && !!editing)}
        onClose={closePanel}
        wide
        title={
          panel?.kind === "edit" ? `Edit ${editing?.invoice_number ?? "invoice"}` : "New invoice"
        }
        description={
          panel?.kind === "edit"
            ? "Changes replace the lines on this invoice."
            : "The invoice number is given when you save."
        }
      >
        {(panel?.kind === "add" || panel?.kind === "edit") && (
          <InvoiceForm
            key={panel.kind === "edit" ? panel.id : "new"}
            invoice={editing}
            lines={editing ? lines.filter((l) => l.invoice_id === editing.id) : []}
            projects={projects}
            clients={clients}
            preset={panel.kind === "add" ? panel.preset : undefined}
            onCancel={closePanel}
            onSaved={(message) => {
              closePanel();
              setNotice({ text: message, tone: "ok" });
            }}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete ${toDelete?.invoice_number ?? "invoice"}?`}
        body="This removes the invoice and its lines for good. The number won't be reused."
        confirmLabel="Delete invoice"
        pendingLabel="Deleting…"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteInvoice(toDelete.id);
          setToDelete(null);
          setPanel(null);
          setNotice({ text: result.message, tone: result.ok ? "ok" : "error" });
        }}
      />
    </>
  );
}

type DraftLine = InvoiceLineInput & { key: number };

let lineKey = 0;
const blankLine = (): DraftLine => ({
  key: ++lineKey,
  description: "",
  detail: "",
  quantity: "1",
  unit_price: "",
});

/** Same sum as the database: a percentage of the subtotal, or a rand amount up to the subtotal. */
function deductionAmount(subtotal: number, kind: DeductionKind, value: string) {
  const v = Number(value.replace(/[\s,R%]/gi, ""));
  if (!value.trim() || !Number.isFinite(v) || v < 0) return 0;
  return kind === "percent"
    ? Math.round(subtotal * Math.min(v, 100)) / 100
    : Math.min(Math.round(v * 100) / 100, subtotal);
}

function lineAmount(l: InvoiceLineInput) {
  const q = Number(l.quantity.replace(/[\s,]/g, ""));
  const p = Number(l.unit_price.replace(/[\s,R]/gi, ""));
  return Number.isFinite(q) && Number.isFinite(p) ? Math.round(q * p * 100) / 100 : 0;
}

export function InvoiceForm({
  invoice,
  lines,
  projects,
  clients,
  preset,
  onCancel,
  onSaved,
}: {
  invoice?: Invoice;
  lines: InvoiceLine[];
  projects: ProjectOption[];
  clients: ClientOption[];
  /** Fills in (and locks) the client, and optionally the project, when started from a client or project. */
  preset?: InvoicePreset;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const presetProject = preset?.projectId
    ? projects.find((p) => p.id === preset.projectId)
    : undefined;
  const lockedClient = preset?.clientId ?? presetProject?.client_id;
  const [clientId, setClientId] = useState(invoice?.client_id ?? lockedClient ?? "");
  const [projectId, setProjectId] = useState(invoice?.project_id ?? presetProject?.id ?? "");
  const [issueDate, setIssueDate] = useState(invoice?.issue_date ?? todayISO());
  const [dueDate, setDueDate] = useState(
    invoice?.due_date ?? addDays(todayISO(), PAYMENT_TERMS_DAYS),
  );
  const [dueTouched, setDueTouched] = useState(!!invoice);
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [clientReference, setClientReference] = useState(invoice?.client_reference ?? "");
  const [deductionLabel, setDeductionLabel] = useState(invoice?.deduction_label ?? "");
  const [deductionKind, setDeductionKind] = useState<DeductionKind>(
    invoice?.deduction_kind ?? "percent",
  );
  const [deductionValue, setDeductionValue] = useState(
    invoice?.deduction_value == null ? "" : String(invoice.deduction_value),
  );
  const [showDeduction, setShowDeduction] = useState(invoice?.deduction_value != null);
  const [draft, setDraft] = useState<DraftLine[]>(() =>
    lines.length > 0
      ? lines.map((l) => ({
          key: ++lineKey,
          description: l.description,
          detail: l.detail ?? "",
          quantity: String(l.quantity),
          unit_price: String(l.unit_price),
        }))
      : [blankLine()],
  );
  const [result, setResult] = useState<InvoiceResult | null>(null);
  const [pending, startTransition] = useTransition();

  const clientProjects = projects.filter((p) => p.client_id === clientId);
  const subtotal = draft.reduce((t, l) => t + lineAmount(l), 0);
  const deduction = showDeduction ? deductionAmount(subtotal, deductionKind, deductionValue) : 0;
  const total = subtotal - deduction;
  const errors = result?.fieldErrors ?? {};
  const lineErrors = result?.lineErrors ?? {};

  function update(key: number, change: Partial<InvoiceLineInput>) {
    setDraft((d) => d.map((l) => (l.key === key ? { ...l, ...change } : l)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const r = await saveInvoice({
        id: invoice?.id,
        client_id: clientId,
        project_id: projectId,
        issue_date: issueDate,
        due_date: dueDate,
        notes,
        client_reference: clientReference,
        deduction_label: showDeduction ? deductionLabel : "",
        deduction_kind: deductionKind,
        deduction_value: showDeduction ? deductionValue : "",
        lines: draft.map(({ description, detail, quantity, unit_price }) => ({
          description,
          detail,
          quantity,
          unit_price,
        })),
      });
      setResult(r);
      if (r.ok) onSaved(r.message);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {result && !result.ok && (
        <p
          role="alert"
          className="rounded-lg bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger-fg"
        >
          {result.message}
        </p>
      )}

      <Field label="Client" name="client_id" required error={errors.client_id}>
        <select
          id="f-client_id"
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value);
            setProjectId("");
          }}
          disabled={!!lockedClient && !invoice}
          className={inputClass}
          {...errorProps("client_id", errors.client_id)}
        >
          <option value="" disabled>
            Choose a client
          </option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.company_name}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Project"
        name="project_id"
        error={errors.project_id}
        hint={
          !clientId
            ? "Choose a client first."
            : clientProjects.length === 0
              ? "This client has no projects. That's fine: projects are optional."
              : "Optional. Leave as No project for small jobs or monthly support."
        }
      >
        <select
          id="f-project_id"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          disabled={!clientId}
          className={inputClass}
          {...errorProps("project_id", errors.project_id)}
        >
          <option value="">No project</option>
          {clientProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Issue date" name="issue_date" required error={errors.issue_date}>
          <input
            id="f-issue_date"
            type="date"
            value={issueDate}
            onChange={(e) => {
              setIssueDate(e.target.value);
              if (!dueTouched && e.target.value) {
                setDueDate(addDays(e.target.value, PAYMENT_TERMS_DAYS));
              }
            }}
            className={inputClass}
            {...errorProps("issue_date", errors.issue_date)}
          />
        </Field>
        <Field
          label="Due date"
          name="due_date"
          required
          error={errors.due_date}
          hint={`Defaults to ${PAYMENT_TERMS_DAYS} days after issue.`}
        >
          <input
            id="f-due_date"
            type="date"
            value={dueDate}
            onChange={(e) => {
              setDueDate(e.target.value);
              setDueTouched(true);
            }}
            className={inputClass}
            {...errorProps("due_date", errors.due_date)}
          />
        </Field>
      </div>

      <Field
        label="Client reference"
        name="client_reference"
        hint="Optional, e.g. the client's purchase order number. Printed as Your reference."
      >
        <input
          id="f-client_reference"
          value={clientReference}
          maxLength={100}
          onChange={(e) => setClientReference(e.target.value)}
          className={inputClass}
        />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">
          Line items
          <span className="text-danger-fg" aria-hidden="true">
            {" "}
            *
          </span>
        </legend>
        {errors.lines && (
          <p className="text-sm font-medium text-danger-fg" role="alert">
            {errors.lines}
          </p>
        )}
        {draft.map((l, index) => (
          <div key={l.key} className="rounded-lg border p-3">
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <label className="col-span-1">
                <span className="sr-only">Line {index + 1} description</span>
                <input
                  value={l.description}
                  onChange={(e) => update(l.key, { description: e.target.value })}
                  placeholder="Description, e.g. Design phase"
                  className={inputClass}
                  aria-invalid={lineErrors[index] ? true : undefined}
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setDraft((d) =>
                    d.length === 1 ? [blankLine()] : d.filter((x) => x.key !== l.key),
                  )
                }
                className="flex size-11 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-danger-fg focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="size-4" aria-hidden="true" />
                <span className="sr-only">Remove line {index + 1}</span>
              </button>
            </div>
            <label className="mt-2 block">
              <span className="sr-only">Line {index + 1} extra detail (optional)</span>
              <input
                value={l.detail}
                onChange={(e) => update(l.key, { detail: e.target.value })}
                placeholder="Extra detail (optional), e.g. Two workshops and a site audit"
                className={cn(inputClass, "text-sm")}
              />
            </label>
            <div className="mt-2 grid grid-cols-[5rem_1fr_auto] items-center gap-2">
              <label>
                <span className="sr-only">Line {index + 1} quantity</span>
                <input
                  value={l.quantity}
                  onChange={(e) => update(l.key, { quantity: e.target.value })}
                  inputMode="decimal"
                  placeholder="Qty"
                  className={inputClass}
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground" aria-hidden="true">
                  × R
                </span>
                <span className="sr-only">Line {index + 1} unit price in Rands</span>
                <input
                  value={l.unit_price}
                  onChange={(e) => update(l.key, { unit_price: e.target.value })}
                  inputMode="decimal"
                  placeholder="Unit price"
                  className={inputClass}
                />
              </label>
              <p className="min-w-24 text-right text-sm font-semibold">
                {formatRand(lineAmount(l))}
              </p>
            </div>
            {lineErrors[index] && (
              <p className="mt-2 text-sm font-medium text-danger-fg">{lineErrors[index]}</p>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setDraft((d) => [...d, blankLine()])}
          className={buttonClass("secondary", "self-start")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add line
        </button>
      </fieldset>

      {showDeduction ? (
        <fieldset className="flex flex-col gap-3 rounded-lg border p-3">
          <legend className="px-1 text-sm font-semibold">Deduction</legend>
          <p className="text-sm text-muted-foreground">
            Taken off the subtotal, for example a venue&apos;s commission. The total due is what is
            left.
          </p>
          <Field
            label="What it's for"
            name="deduction_label"
            required
            error={errors.deduction_label}
          >
            <input
              id="f-deduction_label"
              value={deductionLabel}
              maxLength={80}
              onChange={(e) => setDeductionLabel(e.target.value)}
              placeholder="e.g. Venue commission"
              className={inputClass}
              {...errorProps("deduction_label", errors.deduction_label)}
            />
          </Field>
          <div className="grid grid-cols-[1fr_auto] items-start gap-2">
            <Field label="Amount" name="deduction_value" required error={errors.deduction_value}>
              <input
                id="f-deduction_value"
                value={deductionValue}
                onChange={(e) => setDeductionValue(e.target.value)}
                inputMode="decimal"
                placeholder={deductionKind === "percent" ? "e.g. 30" : "e.g. 500"}
                className={inputClass}
                {...errorProps("deduction_value", errors.deduction_value)}
              />
            </Field>
            <Field label="As" name="deduction_kind">
              <select
                id="f-deduction_kind"
                value={deductionKind}
                onChange={(e) => setDeductionKind(e.target.value as DeductionKind)}
                className={inputClass}
              >
                <option value="percent">% of subtotal</option>
                <option value="amount">Rands</option>
              </select>
            </Field>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowDeduction(false);
              setDeductionLabel("");
              setDeductionValue("");
            }}
            className={buttonClass("ghost", "self-start text-danger-fg")}
          >
            <X className="size-4" aria-hidden="true" />
            Remove deduction
          </button>
        </fieldset>
      ) : (
        <button
          type="button"
          onClick={() => setShowDeduction(true)}
          className={buttonClass("secondary", "self-start")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add a deduction (e.g. venue commission)
        </button>
      )}

      <div className="rounded-card bg-hero px-4 py-3 text-hero-foreground" aria-live="polite">
        {deduction > 0 && (
          <>
            <div className="flex items-center justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatRand(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>Less {deductionLabel.trim() || "deduction"}</span>
              <span>- {formatRand(deduction)}</span>
            </div>
          </>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Total due (no VAT)</span>
          <span className="text-xl font-bold">{formatRand(total)}</span>
        </div>
      </div>

      <Field label="Notes on the invoice" name="notes" hint="Optional, e.g. payment reference.">
        <textarea
          id="f-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={cn(inputClass, "resize-y")}
        />
      </Field>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("secondary")} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={buttonClass()} disabled={pending}>
          {pending ? "Saving…" : invoice ? "Save changes" : "Create invoice"}
        </button>
      </div>
    </form>
  );
}
