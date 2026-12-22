"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Eye,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { Sheet } from "@/components/sheet";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  TableScroll,
  buttonClass,
  inputClass,
  td,
  tdStrong,
  th,
} from "@/components/ui";
import type { BadgeTone, Client, ClientStatus, InvoiceStatus, ProjectStatus } from "@/lib/data";
import { formatDate, formatRand } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteClient, saveClient, type ClientFormState } from "./actions";

export type DirectoryProject = {
  id: string;
  client_id: string;
  name: string;
  due_date: string | null;
  budget: number | null;
  status: { label: string; badge: BadgeTone; code: ProjectStatus };
};

export type DirectoryInvoice = {
  id: string;
  client_id: string;
  invoice_number: string;
  project_name: string;
  due_date: string;
  total: number;
  status: { label: string; badge: BadgeTone; code: InvoiceStatus };
};

type Panel = { kind: "add" } | { kind: "edit"; id: string } | { kind: "view"; id: string } | null;

export function ClientDirectory({
  clients,
  statuses,
  projects,
  invoices,
}: {
  clients: Client[];
  statuses: ClientStatus[];
  projects: DirectoryProject[];
  invoices: DirectoryInvoice[];
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [panel, setPanel] = useState<Panel>(null);
  const [toDelete, setToDelete] = useState<Client | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "error" } | null>(null);

  const statusByCode = useMemo(() => new Map(statuses.map((s) => [s.code, s])), [statuses]);
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const stats = useMemo(() => {
    const byClient = new Map<string, { projects: number; billed: number }>();
    for (const c of clients) byClient.set(c.id, { projects: 0, billed: 0 });
    for (const p of projects) {
      const s = byClient.get(p.client_id);
      if (s) s.projects += 1;
    }
    for (const i of invoices) {
      const s = byClient.get(i.client_id);
      if (s) s.billed += i.total;
    }
    return byClient;
  }, [clients, projects, invoices]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of clients) m.set(c.status, (m.get(c.status) ?? 0) + 1);
    return m;
  }, [clients]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (!q) return true;
      return [c.company_name, c.contact_name, c.email, c.phone ?? ""].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [clients, query, filter]);

  // Notices fade away on their own after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const panelClient = panel && panel.kind !== "add" ? clientById.get(panel.id) : undefined;
  const filtering = query.trim() !== "" || filter !== "all";

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle={`${clients.length} ${clients.length === 1 ? "client" : "clients"}`}
      >
        <button type="button" className={buttonClass()} onClick={() => setPanel({ kind: "add" })}>
          <Plus className="size-4" aria-hidden="true" />
          Add client
        </button>
      </PageHeader>

      <div aria-live="polite" className="empty:hidden">
        {notice && (
          <p
            role={notice.tone === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium",
              notice.tone === "ok"
                ? "bg-success-bg text-success-fg"
                : "bg-danger-bg text-danger-fg",
            )}
          >
            {notice.text}
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="-my-1 -mr-2 rounded p-1 opacity-70 hover:opacity-100"
            >
              <X className="size-4" aria-hidden="true" />
              <span className="sr-only">Dismiss</span>
            </button>
          </p>
        )}
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="All clients" />
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <label className="relative block sm:max-w-xs sm:flex-1">
            <span className="sr-only">Search clients</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, contact, email or phone"
              className={cn(inputClass, "pl-9")}
            />
          </label>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
              All <span className="opacity-70">{clients.length}</span>
            </FilterChip>
            {statuses.map((s) => (
              <FilterChip key={s.code} active={filter === s.code} onClick={() => setFilter(s.code)}>
                {s.label} <span className="opacity-70">{counts.get(s.code) ?? 0}</span>
              </FilterChip>
            ))}
          </div>
        </div>

        {clients.length === 0 ? (
          <EmptyState
            title="No clients yet"
            body="Add your first client to start tracking projects and invoices."
            action={
              <button
                type="button"
                className={buttonClass()}
                onClick={() => setPanel({ kind: "add" })}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add client
              </button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No clients match"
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
          <TableScroll>
            <table className="w-full border-separate border-spacing-0 [&_tbody_tr:last-child_td]:border-b-0 [&_tbody_tr:last-child_th]:border-b-0">
              <thead>
                <tr>
                  <th scope="col" className={th}>
                    Company
                  </th>
                  <th scope="col" className={th}>
                    Contact
                  </th>
                  <th scope="col" className={th}>
                    Email
                  </th>
                  <th scope="col" className={th}>
                    Phone
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Projects
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Billed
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
                {visible.map((c) => {
                  const status = statusByCode.get(c.status);
                  const s = stats.get(c.id);
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-muted/50">
                      <th scope="row" className={`${tdStrong} text-left`}>
                        <button
                          type="button"
                          onClick={() => setPanel({ kind: "view", id: c.id })}
                          className="rounded text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {c.company_name}
                        </button>
                      </th>
                      <td className={td}>{c.contact_name}</td>
                      <td className={td}>
                        <a
                          href={`mailto:${c.email}`}
                          className="text-primary hover:text-primary-hover"
                        >
                          {c.email}
                        </a>
                      </td>
                      <td className={td}>{c.phone ?? "None"}</td>
                      <td className={`${td} text-right`}>{s?.projects ?? 0}</td>
                      <td className={`${tdStrong} text-right`}>{formatRand(s?.billed ?? 0)}</td>
                      <td className={td}>
                        <Badge tone={status?.badge ?? "neutral"}>{status?.label ?? c.status}</Badge>
                      </td>
                      <td className={`${td} py-1 text-right`}>
                        <RowMenu
                          label={c.company_name}
                          onView={() => setPanel({ kind: "view", id: c.id })}
                          onEdit={() => setPanel({ kind: "edit", id: c.id })}
                          onDelete={() => setToDelete(c)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Card>

      <Sheet
        open={panel?.kind === "add" || (panel?.kind === "edit" && !!panelClient)}
        onClose={() => setPanel(null)}
        title={panel?.kind === "edit" ? "Edit client" : "Add client"}
        description={
          panel?.kind === "edit" ? panelClient?.company_name : "Fields marked * are required."
        }
      >
        {(panel?.kind === "add" || panel?.kind === "edit") && (
          <ClientForm
            key={panel.kind === "edit" ? panel.id : "new"}
            client={panel.kind === "edit" ? panelClient : undefined}
            statuses={statuses}
            onCancel={() => setPanel(null)}
            onSaved={(message) => {
              setPanel(null);
              setNotice({ text: message, tone: "ok" });
            }}
          />
        )}
      </Sheet>

      <Sheet
        open={panel?.kind === "view" && !!panelClient}
        onClose={() => setPanel(null)}
        wide
        title={panelClient?.company_name ?? "Client"}
        description={
          panelClient && (
            <Badge tone={statusByCode.get(panelClient.status)?.badge ?? "neutral"}>
              {statusByCode.get(panelClient.status)?.label ?? panelClient.status}
            </Badge>
          )
        }
        footer={
          panelClient && (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={buttonClass("ghost", "text-danger-fg hover:text-danger-fg")}
                onClick={() => setToDelete(panelClient)}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Delete
              </button>
              <button
                type="button"
                className={buttonClass()}
                onClick={() => setPanel({ kind: "edit", id: panelClient.id })}
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edit client
              </button>
            </div>
          )
        }
      >
        {panel?.kind === "view" && panelClient && (
          <ClientDetail
            key={panelClient.id}
            client={panelClient}
            projects={projects.filter((p) => p.client_id === panelClient.id)}
            invoices={invoices.filter((i) => i.client_id === panelClient.id)}
          />
        )}
      </Sheet>

      <ConfirmDelete
        client={toDelete}
        onClose={() => setToDelete(null)}
        onDone={(result) => {
          setToDelete(null);
          // Close any open panel so the message on the page can be seen.
          setPanel(null);
          setNotice({ text: result.message, tone: result.ok ? "ok" : "error" });
        }}
      />
    </>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-9",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** The three-dot menu at the end of each row. */
function RowMenu({
  label,
  onView,
  onEdit,
  onDelete,
}: {
  label: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const close = () => setPos(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPos(null);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (
        !menuRef.current?.contains(e.target as Node) &&
        !buttonRef.current?.contains(e.target as Node)
      ) {
        setPos(null);
      }
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  function toggle() {
    if (open) return setPos(null);
    const r = buttonRef.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
  }

  function pick(fn: () => void) {
    setPos(null);
    fn();
  }

  const item =
    "flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm font-medium outline-none hover:bg-muted focus-visible:bg-muted";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
      >
        <MoreHorizontal className="size-5" aria-hidden="true" />
        <span className="sr-only">Actions for {label}</span>
      </button>
      {pos && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Actions for ${label}`}
          style={{ top: pos.top, right: pos.right }}
          className="fixed z-30 w-44 rounded-lg border bg-card p-1 shadow-hero motion-safe:animate-[pop-in_120ms_ease-out]"
        >
          <button type="button" role="menuitem" className={item} onClick={() => pick(onView)}>
            <Eye className="size-4 text-muted-foreground" aria-hidden="true" />
            View details
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => pick(onEdit)}>
            <Pencil className="size-4 text-muted-foreground" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            className={cn(item, "text-danger-fg")}
            onClick={() => pick(onDelete)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete
          </button>
        </div>
      )}
    </>
  );
}

function Field({
  label,
  name,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`f-${name}`} className="text-sm font-semibold">
        {label}
        {required && (
          <span className="text-danger-fg" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`f-${name}-error`} className="text-sm font-medium text-danger-fg">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

function ClientForm({
  client,
  statuses,
  onCancel,
  onSaved,
}: {
  client?: Client;
  statuses: ClientStatus[];
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [state, action, pending] = useActionState(
    async (prev: ClientFormState, formData: FormData) => {
      const result = await saveClient(prev, formData);
      if (result.ok) onSaved(result.message ?? "Saved.");
      return result;
    },
    { ok: false },
  );
  const errors = state.fieldErrors ?? {};
  const err = (name: keyof typeof errors) =>
    errors[name] ? { "aria-invalid": true as const, "aria-describedby": `f-${name}-error` } : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {client && <input type="hidden" name="id" value={client.id} />}

      {state.message && !state.ok && (
        <p
          role="alert"
          className="rounded-lg bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger-fg"
        >
          {state.message}
        </p>
      )}

      <Field label="Company name" name="company_name" required error={errors.company_name}>
        <input
          id="f-company_name"
          name="company_name"
          defaultValue={client?.company_name}
          required
          maxLength={200}
          autoComplete="organization"
          className={inputClass}
          {...err("company_name")}
        />
      </Field>
      <Field label="Contact person" name="contact_name" required error={errors.contact_name}>
        <input
          id="f-contact_name"
          name="contact_name"
          defaultValue={client?.contact_name}
          required
          autoComplete="name"
          className={inputClass}
          {...err("contact_name")}
        />
      </Field>
      <Field label="Email" name="email" required error={errors.email}>
        <input
          id="f-email"
          name="email"
          type="email"
          defaultValue={client?.email}
          required
          autoComplete="email"
          inputMode="email"
          className={inputClass}
          {...err("email")}
        />
      </Field>
      <Field label="Phone" name="phone" error={errors.phone}>
        <input
          id="f-phone"
          name="phone"
          type="tel"
          defaultValue={client?.phone ?? ""}
          autoComplete="tel"
          className={inputClass}
          {...err("phone")}
        />
      </Field>
      <Field label="Status" name="status" error={errors.status}>
        <select
          id="f-status"
          name="status"
          defaultValue={client?.status ?? "lead"}
          className={inputClass}
          {...err("status")}
        >
          {statuses.map((s) => (
            <option key={s.code} value={s.code}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notes" name="notes" error={errors.notes}>
        <textarea
          id="f-notes"
          name="notes"
          rows={4}
          defaultValue={client?.notes ?? ""}
          className={cn(inputClass, "resize-y")}
          {...err("notes")}
        />
      </Field>

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("secondary")} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={buttonClass()} disabled={pending}>
          {pending ? "Saving…" : client ? "Save changes" : "Add client"}
        </button>
      </div>
    </form>
  );
}

function ClientDetail({
  client,
  projects,
  invoices,
}: {
  client: Client;
  projects: DirectoryProject[];
  invoices: DirectoryInvoice[];
}) {
  const [tab, setTab] = useState<"projects" | "invoices">("projects");
  const billed = invoices.reduce((t, i) => t + i.total, 0);
  const outstanding = invoices
    .filter((i) => i.status.code !== "paid")
    .reduce((t, i) => t + i.total, 0);

  const tabs = [
    { id: "projects" as const, label: "Projects", count: projects.length },
    { id: "invoices" as const, label: "Invoices", count: invoices.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-label="Contact details"
        className="flex flex-col gap-3 rounded-card border bg-muted/40 p-4"
      >
        <p className="flex items-center gap-2.5 text-sm">
          <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="font-semibold">{client.contact_name}</span>
        </p>
        <p className="flex items-center gap-2.5 text-sm">
          <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <a
            href={`mailto:${client.email}`}
            className="break-all text-primary hover:text-primary-hover"
          >
            {client.email}
          </a>
        </p>
        <p className="flex items-center gap-2.5 text-sm">
          <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {client.phone ? (
            <a
              href={`tel:${client.phone.replace(/\s/g, "")}`}
              className="text-primary hover:text-primary-hover"
            >
              {client.phone}
            </a>
          ) : (
            <span className="text-muted-foreground">No phone number</span>
          )}
        </p>
        {client.notes && (
          <p className="border-t pt-3 text-sm whitespace-pre-line text-muted-foreground">
            {client.notes}
          </p>
        )}
      </section>

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-card border p-3">
          <dt className="text-xs font-semibold text-muted-foreground">Billed</dt>
          <dd className="mt-1 text-lg font-bold">{formatRand(billed)}</dd>
        </div>
        <div className="rounded-card border p-3">
          <dt className="text-xs font-semibold text-muted-foreground">Outstanding</dt>
          <dd className={cn("mt-1 text-lg font-bold", outstanding > 0 && "text-accent-amber")}>
            {formatRand(outstanding)}
          </dd>
        </div>
      </dl>

      <div>
        <div role="tablist" aria-label="Client records" className="flex gap-1 border-b">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={cn(
                "-mb-px flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary",
                tab === t.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{t.count}</span>
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-3">
          {tab === "projects" ? (
            projects.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No projects for this client yet. Projects get their own add form in the next
                section.
              </p>
            ) : (
              <ul className="flex flex-col divide-y">
                {projects.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Due {formatDate(p.due_date)}
                        {p.budget !== null && ` · ${formatRand(p.budget)}`}
                      </p>
                    </div>
                    <Badge tone={p.status.badge}>{p.status.label}</Badge>
                  </li>
                ))}
              </ul>
            )
          ) : invoices.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No invoices for this client yet.
            </p>
          ) : (
            <ul className="flex flex-col divide-y">
              {invoices.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {i.invoice_number} · {formatRand(i.total)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {i.project_name} · due {formatDate(i.due_date)}
                    </p>
                  </div>
                  <Badge tone={i.status.badge}>{i.status.label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfirmDelete({
  client,
  onClose,
  onDone,
}: {
  client: Client | null;
  onClose: () => void;
  onDone: (result: { ok: boolean; message: string }) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (client && !dialog.open) dialog.showModal();
    if (!client && dialog.open) dialog.close();
  }, [client]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card bg-card p-5 text-foreground shadow-hero backdrop:bg-foreground/40 motion-safe:open:animate-[pop-in_150ms_ease-out]"
    >
      <h2 id="confirm-title" className="text-lg font-bold">
        Delete {client?.company_name}?
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        This removes the client for good. Clients with projects or invoices can&apos;t be deleted;
        set them to Inactive instead.
      </p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("secondary")} onClick={onClose} autoFocus>
          Cancel
        </button>
        <button
          type="button"
          className={buttonClass("danger")}
          disabled={pending}
          onClick={() => {
            if (!client) return;
            startTransition(async () => {
              onDone(await deleteClient(client.id));
            });
          }}
        >
          {pending ? "Deleting…" : "Delete client"}
        </button>
      </div>
    </dialog>
  );
}
