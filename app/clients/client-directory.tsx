"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Eye, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2, UserRound } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field, errorProps } from "@/components/field";
import { submitWithoutReset } from "@/components/submit";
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
import type { BadgeTone, Client, ClientStatus, InvoiceStatus, ProjectStatus } from "@/lib/model";
import { formatDate, formatRand } from "@/lib/format";
import { href } from "@/lib/nav";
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
  project_name: string | null;
  due_date: string;
  total: number;
  status: { label: string; badge: BadgeTone; code: InvoiceStatus };
};

export type DirectoryApplication = {
  id: string;
  client_id: string;
  name: string;
  type_label: string;
  status: { label: string; badge: BadgeTone };
};

export type ClientTab = "projects" | "applications" | "invoices";

const rowLink =
  "flex min-h-11 items-center justify-between gap-3 rounded py-3 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary";

type Panel =
  | { kind: "add" }
  | { kind: "edit"; id: string; fromView?: boolean }
  | { kind: "view"; id: string }
  | null;

export function ClientDirectory({
  clients,
  statuses,
  projects,
  invoices,
  applications,
  initialOpen,
  initialTab,
}: {
  clients: Client[];
  statuses: ClientStatus[];
  projects: DirectoryProject[];
  invoices: DirectoryInvoice[];
  applications: DirectoryApplication[];
  initialOpen?: string;
  initialTab?: ClientTab;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [panel, setPanel] = useState<Panel>(initialOpen ? { kind: "view", id: initialOpen } : null);
  const [toDelete, setToDelete] = useState<Client | null>(null);
  const [notice, setNotice] = useNotice();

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

  /** After editing from the client's details, go back to the details. */
  function closeForm() {
    setPanel(panel?.kind === "edit" && panel.fromView ? { kind: "view", id: panel.id } : null);
  }

  function menuItems(c: Client): RowMenuItem[] {
    return [
      { label: "View details", icon: Eye, onSelect: () => setPanel({ kind: "view", id: c.id }) },
      { label: "Edit", icon: Pencil, onSelect: () => setPanel({ kind: "edit", id: c.id }) },
      { label: "Delete", icon: Trash2, danger: true, onSelect: () => setToDelete(c) },
    ];
  }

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

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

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
          <>
            <MobileList label="Clients">
              {visible.map((c) => {
                const status = statusByCode.get(c.status);
                const s = stats.get(c.id);
                return (
                  <MobileCard
                    key={c.id}
                    title={c.company_name}
                    subtitle={c.contact_name}
                    onOpen={() => setPanel({ kind: "view", id: c.id })}
                    badge={
                      <Badge tone={status?.badge ?? "neutral"}>{status?.label ?? c.status}</Badge>
                    }
                    menu={<RowMenu label={c.company_name} items={menuItems(c)} />}
                    fields={[
                      {
                        label: "Email",
                        value: (
                          <a href={`mailto:${c.email}`} className="text-primary">
                            {c.email}
                          </a>
                        ),
                        wide: true,
                      },
                      {
                        label: "Phone",
                        value: c.phone ? (
                          <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="text-primary">
                            {c.phone}
                          </a>
                        ) : (
                          "None"
                        ),
                      },
                      { label: "Projects", value: s?.projects ?? 0 },
                      { label: "Billed", value: formatRand(s?.billed ?? 0) },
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
                          <Badge tone={status?.badge ?? "neutral"}>
                            {status?.label ?? c.status}
                          </Badge>
                        </td>
                        <td className={`${td} py-1 text-right`}>
                          <RowMenu label={c.company_name} items={menuItems(c)} />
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
        open={panel?.kind === "add" || (panel?.kind === "edit" && !!panelClient)}
        onClose={closeForm}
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
            onCancel={closeForm}
            onSaved={(message) => {
              closeForm();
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
                onClick={() => setPanel({ kind: "edit", id: panelClient.id, fromView: true })}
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
            applications={applications.filter((a) => a.client_id === panelClient.id)}
            initialTab={panelClient.id === initialOpen ? initialTab : undefined}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete ${toDelete?.company_name ?? "client"}?`}
        body="This removes the client for good. Clients with projects or invoices can't be deleted; set them to Inactive instead."
        confirmLabel="Delete client"
        pendingLabel="Deleting…"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteClient(toDelete.id);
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
  const err = (name: keyof typeof errors) => errorProps(name, errors[name]);

  return (
    <form onSubmit={submitWithoutReset(action)} noValidate className="flex flex-col gap-4">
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
      <Field
        label="Billing address"
        name="billing_address"
        error={errors.billing_address}
        hint="Optional. Printed under Billed to on invoices, one line per line."
      >
        <textarea
          id="f-billing_address"
          name="billing_address"
          rows={3}
          defaultValue={client?.billing_address ?? ""}
          autoComplete="street-address"
          className={cn(inputClass, "resize-y")}
          {...err("billing_address")}
        />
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
  applications,
  initialTab,
}: {
  client: Client;
  projects: DirectoryProject[];
  invoices: DirectoryInvoice[];
  applications: DirectoryApplication[];
  initialTab?: ClientTab;
}) {
  const [tab, setTab] = useState<ClientTab>(initialTab ?? "projects");
  // Every link from this panel brings you back to this client, on the same tab.
  const self = (t: ClientTab) => href("/clients", { open: client.id, tab: t });
  const newHref: Record<ClientTab, string> = {
    projects: href("/projects", { new: "1", client: client.id, back: self("projects") }),
    applications: href("/applications", {
      new: "1",
      client: client.id,
      back: self("applications"),
    }),
    invoices: href("/invoices", { new: "1", client: client.id, back: self("invoices") }),
  };
  const billed = invoices.reduce((t, i) => t + i.total, 0);
  const outstanding = invoices
    .filter((i) => i.status.code !== "paid")
    .reduce((t, i) => t + i.total, 0);

  const tabs = [
    { id: "projects" as const, label: "Projects", count: projects.length },
    { id: "applications" as const, label: "Apps", count: applications.length },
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
        {client.billing_address && (
          <p className="flex items-start gap-2.5 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="whitespace-pre-line">{client.billing_address}</span>
          </p>
        )}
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
          <div className="flex justify-end">
            <Link href={newHref[tab]} className={buttonClass("secondary")}>
              <Plus className="size-4" aria-hidden="true" />
              {tab === "projects"
                ? "New project"
                : tab === "applications"
                  ? "New app"
                  : "New invoice"}
            </Link>
          </div>
          {tab === "projects" ? (
            projects.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No projects for this client yet.
              </p>
            ) : (
              <ul className="flex flex-col divide-y">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={href("/projects", { open: p.id, back: self("projects") })}
                      className={rowLink}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{p.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {[
                            p.due_date ? `Due ${formatDate(p.due_date)}` : "No due date",
                            p.budget !== null ? formatRand(p.budget) : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <Badge tone={p.status.badge}>{p.status.label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          ) : tab === "applications" ? (
            applications.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No applications for this client yet.
              </p>
            ) : (
              <ul className="flex flex-col divide-y">
                {applications.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={href("/applications", { open: a.id, back: self("applications") })}
                      className={rowLink}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{a.name}</span>
                        <span className="block text-xs text-muted-foreground">{a.type_label}</span>
                      </span>
                      <Badge tone={a.status.badge}>{a.status.label}</Badge>
                    </Link>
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
                <li key={i.id}>
                  <Link
                    href={href(`/invoices/${i.id}`, { back: self("invoices") })}
                    className={rowLink}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">
                        {i.invoice_number} · {formatRand(i.total)}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {i.project_name ?? "No project"} · due {formatDate(i.due_date)}
                      </span>
                    </span>
                    <Badge tone={i.status.badge}>{i.status.label}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
