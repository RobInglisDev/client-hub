"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useMemo, useState } from "react";
import { ExternalLink, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
  MobileCard,
  MobileList,
  PageHeader,
  TableScroll,
  buttonClass,
  inputClass,
  td,
  tdStrong,
  th,
} from "@/components/ui";
import {
  APP_STATUSES,
  APP_TYPES,
  PROJECT_STAGES,
  PROJECT_STATUSES,
  type AppStatus,
  type AppType,
  type Application,
  type ProjectStage,
  type ProjectStatus,
} from "@/lib/model";
import { formatDate } from "@/lib/format";
import { href } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { deleteApplication, saveApplication, type ApplicationFormState } from "./actions";

type ClientOption = { id: string; company_name: string };
type LinkedProject = {
  id: string;
  name: string;
  application_id: string;
  status: ProjectStatus;
  stage: ProjectStage;
  due_date: string | null;
};
export type ApplicationPanel =
  | { kind: "add"; clientId?: string }
  | { kind: "edit"; id: string; fromView?: boolean }
  | { kind: "view"; id: string }
  | null;
type Panel = ApplicationPanel;

const STATUS_ORDER: AppStatus[] = ["in_development", "live", "retired"];
const TYPE_ORDER: AppType[] = ["web", "phone", "other"];

/** Shows a stored address without the https:// in front. */
function shortLink(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

export function ApplicationWorkspace({
  applications,
  clients,
  projects,
  initialPanel = null,
  back,
}: {
  applications: Application[];
  clients: ClientOption[];
  projects: LinkedProject[];
  initialPanel?: Panel;
  /** Where to go when the panel that was opened from a link is closed. */
  back?: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AppStatus | "all">("all");
  const [panel, setPanel] = useState<Panel>(initialPanel);
  const [returnTo, setReturnTo] = useState(back);
  const router = useRouter();

  /** Close the panel: back to the app's details after an edit, else back to where it was opened from. */
  function closePanel() {
    if (panel?.kind === "edit" && panel.fromView) {
      setPanel({ kind: "view", id: panel.id });
      return;
    }
    setPanel(null);
    if (returnTo) {
      setReturnTo(undefined);
      router.push(returnTo);
    }
  }
  const [toDelete, setToDelete] = useState<Application | null>(null);
  const [notice, setNotice] = useNotice();

  const clientName = useMemo(() => new Map(clients.map((c) => [c.id, c.company_name])), [clients]);
  const projectsByApp = useMemo(() => {
    const m = new Map<string, LinkedProject[]>();
    for (const p of projects) m.set(p.application_id, [...(m.get(p.application_id) ?? []), p]);
    return m;
  }, [projects]);

  const counts = useMemo(() => {
    const m = new Map<AppStatus, number>();
    for (const a of applications) m.set(a.status, (m.get(a.status) ?? 0) + 1);
    return m;
  }, [applications]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((a) => {
      if (filter !== "all" && a.status !== filter) return false;
      if (!q) return true;
      return [a.name, clientName.get(a.client_id) ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [applications, query, filter, clientName]);

  function menuItems(a: Application): RowMenuItem[] {
    return [
      { label: "View details", icon: Eye, onSelect: () => setPanel({ kind: "view", id: a.id }) },
      { label: "Edit", icon: Pencil, onSelect: () => setPanel({ kind: "edit", id: a.id }) },
      { label: "Delete", icon: Trash2, danger: true, onSelect: () => setToDelete(a) },
    ];
  }

  const current =
    panel && panel.kind !== "add" ? applications.find((a) => a.id === panel.id) : undefined;
  const filtering = query.trim() !== "" || filter !== "all";
  const live = counts.get("live") ?? 0;

  const addButton = (
    <button
      type="button"
      className={buttonClass()}
      onClick={() => setPanel({ kind: "add" })}
      disabled={clients.length === 0}
    >
      <Plus className="size-4" aria-hidden="true" />
      Add application
    </button>
  );

  return (
    <>
      <PageHeader
        title="Applications"
        subtitle={`${applications.length} ${applications.length === 1 ? "application" : "applications"} · ${live} live`}
      >
        {addButton}
      </PageHeader>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <Card className="overflow-hidden">
        <CardHeader title="All applications" />
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <label className="relative block sm:max-w-xs sm:flex-1">
            <span className="sr-only">Search applications</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search application or client"
              className={cn(inputClass, "pl-9")}
            />
          </label>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
            <Chip active={filter === "all"} onClick={() => setFilter("all")}>
              All <span className="opacity-70">{applications.length}</span>
            </Chip>
            {STATUS_ORDER.map((s) => (
              <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>
                {APP_STATUSES[s].label} <span className="opacity-70">{counts.get(s) ?? 0}</span>
              </Chip>
            ))}
          </div>
        </div>

        {applications.length === 0 ? (
          <EmptyState
            title="No applications yet"
            body={
              clients.length === 0
                ? "Add a client first, then record the applications you build for them."
                : "Add an application when a project produces something that lives on, like a website or phone app."
            }
            action={clients.length > 0 ? addButton : undefined}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No applications match"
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
            <MobileList label="Applications">
              {visible.map((a) => (
                <MobileCard
                  key={a.id}
                  title={a.name}
                  subtitle={clientName.get(a.client_id) ?? "Unknown client"}
                  onOpen={() => setPanel({ kind: "view", id: a.id })}
                  badge={
                    <Badge tone={APP_STATUSES[a.status].badge}>
                      {APP_STATUSES[a.status].label}
                    </Badge>
                  }
                  menu={<RowMenu label={a.name} items={menuItems(a)} />}
                  fields={[
                    { label: "Type", value: APP_TYPES[a.app_type].label },
                    { label: "Live since", value: formatDate(a.go_live_date) },
                    { label: "Projects", value: projectsByApp.get(a.id)?.length ?? 0 },
                    {
                      label: "Live link",
                      value: a.live_url ? (
                        <a
                          href={a.live_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary"
                        >
                          {shortLink(a.live_url)}
                        </a>
                      ) : (
                        "None"
                      ),
                    },
                  ]}
                />
              ))}
            </MobileList>
            <TableScroll>
              <table className="w-full border-separate border-spacing-0 [&_tbody_tr:last-child_td]:border-b-0 [&_tbody_tr:last-child_th]:border-b-0">
                <thead>
                  <tr>
                    <th scope="col" className={th}>
                      Application
                    </th>
                    <th scope="col" className={th}>
                      Client
                    </th>
                    <th scope="col" className={th}>
                      Type
                    </th>
                    <th scope="col" className={th}>
                      Live since
                    </th>
                    <th scope="col" className={th}>
                      Live link
                    </th>
                    <th scope="col" className={`${th} text-right`}>
                      Projects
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
                  {visible.map((a) => (
                    <tr key={a.id} className="transition-colors hover:bg-muted/50">
                      <th scope="row" className={`${tdStrong} text-left`}>
                        <button
                          type="button"
                          onClick={() => setPanel({ kind: "view", id: a.id })}
                          className="rounded text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {a.name}
                        </button>
                      </th>
                      <td className={td}>{clientName.get(a.client_id) ?? "Unknown"}</td>
                      <td className={td}>{APP_TYPES[a.app_type].label}</td>
                      <td className={td}>{formatDate(a.go_live_date)}</td>
                      <td className={td}>
                        {a.live_url ? (
                          <a
                            href={a.live_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:text-primary-hover"
                          >
                            {shortLink(a.live_url)}
                          </a>
                        ) : (
                          "None"
                        )}
                      </td>
                      <td className={`${td} text-right`}>{projectsByApp.get(a.id)?.length ?? 0}</td>
                      <td className={td}>
                        <Badge tone={APP_STATUSES[a.status].badge}>
                          {APP_STATUSES[a.status].label}
                        </Badge>
                      </td>
                      <td className={`${td} py-1 text-right`}>
                        <RowMenu label={a.name} items={menuItems(a)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </>
        )}
      </Card>

      <Sheet
        open={panel?.kind === "add" || (panel?.kind === "edit" && !!current)}
        onClose={closePanel}
        title={panel?.kind === "edit" ? "Edit application" : "Add application"}
        description={panel?.kind === "edit" ? current?.name : "Fields marked * are required."}
      >
        {(panel?.kind === "add" || panel?.kind === "edit") && (
          <ApplicationForm
            key={panel.kind === "edit" ? panel.id : "new"}
            application={panel.kind === "edit" ? current : undefined}
            clients={clients}
            lockedClientId={panel.kind === "add" ? panel.clientId : undefined}
            onCancel={closePanel}
            onSaved={(message) => {
              closePanel();
              setNotice({ text: message, tone: "ok" });
            }}
          />
        )}
      </Sheet>

      <Sheet
        open={panel?.kind === "view" && !!current}
        onClose={closePanel}
        wide
        title={current?.name ?? "Application"}
        description={
          current && (
            <Badge tone={APP_STATUSES[current.status].badge}>
              {APP_STATUSES[current.status].label}
            </Badge>
          )
        }
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={buttonClass("ghost", "text-danger-fg hover:text-danger-fg")}
                onClick={() => setToDelete(current)}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Delete
              </button>
              <button
                type="button"
                className={buttonClass()}
                onClick={() => setPanel({ kind: "edit", id: current.id, fromView: true })}
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edit application
              </button>
            </div>
          )
        }
      >
        {panel?.kind === "view" && current && (
          <ApplicationDetail
            application={current}
            clientName={clientName.get(current.client_id) ?? "Unknown client"}
            projects={projectsByApp.get(current.id) ?? []}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete ${toDelete?.name ?? "application"}?`}
        body="This removes the application. Its projects and invoices stay, they just lose the link to it. To keep its history, set it to Retired instead."
        confirmLabel="Delete application"
        pendingLabel="Deleting…"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteApplication(toDelete.id);
          setToDelete(null);
          setPanel(null);
          setNotice({ text: result.message, tone: result.ok ? "ok" : "error" });
        }}
      />
    </>
  );
}

function Chip({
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

function ApplicationDetail({
  application: a,
  clientName,
  projects,
}: {
  application: Application;
  clientName: string;
  projects: LinkedProject[];
}) {
  const self = href("/applications", { open: a.id });
  const links = [
    { label: "Live link", url: a.live_url },
    { label: "Code", url: a.code_url },
  ];
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-card border bg-muted/40 p-4 text-sm">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Client</dt>
          <dd className="font-semibold">{clientName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Type</dt>
          <dd className="font-semibold">{APP_TYPES[a.app_type].label}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Live since</dt>
          <dd className="font-semibold">{formatDate(a.go_live_date)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Status</dt>
          <dd className="font-semibold">{APP_STATUSES[a.status].label}</dd>
        </div>
        {links.map((l) => (
          <div key={l.label} className="col-span-2 min-w-0">
            <dt className="text-xs text-muted-foreground">{l.label}</dt>
            <dd>
              {l.url ? (
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold break-all text-primary hover:text-primary-hover"
                >
                  {shortLink(l.url)}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </dd>
          </div>
        ))}
        {a.notes && (
          <p className="col-span-2 border-t pt-3 whitespace-pre-line text-muted-foreground">
            {a.notes}
          </p>
        )}
      </dl>

      <section aria-labelledby="app-projects">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="app-projects" className="text-sm font-bold">
              Project history
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Every project that built or changed this application.
            </p>
          </div>
          <Link
            href={href("/projects", { new: "1", client: a.client_id, app: a.id, back: self })}
            className={buttonClass("secondary", "shrink-0")}
          >
            <Plus className="size-4" aria-hidden="true" />
            New project
          </Link>
        </div>
        {projects.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No projects linked yet. Start one with New project.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col divide-y">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={href("/projects", { open: p.id, back: self })}
                  className="flex min-h-11 items-center justify-between gap-3 rounded py-3 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      Stage: {PROJECT_STAGES[p.stage].label} · due {formatDate(p.due_date)}
                    </span>
                  </span>
                  <Badge tone={PROJECT_STATUSES[p.status].badge}>
                    {PROJECT_STATUSES[p.status].label}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ApplicationForm({
  application,
  clients,
  lockedClientId,
  onCancel,
  onSaved,
}: {
  application?: Application;
  clients: ClientOption[];
  /** Fills in and locks the client when started from a client's screen. */
  lockedClientId?: string;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [state, action, pending] = useActionState(
    async (prev: ApplicationFormState, formData: FormData) => {
      const result = await saveApplication(prev, formData);
      if (result.ok) onSaved(result.message ?? "Saved.");
      return result;
    },
    { ok: false },
  );
  const errors = state.fieldErrors ?? {};
  const err = (name: keyof typeof errors) => errorProps(name, errors[name]);

  return (
    <form onSubmit={submitWithoutReset(action)} noValidate className="flex flex-col gap-4">
      {application && <input type="hidden" name="id" value={application.id} />}

      {state.message && !state.ok && (
        <p
          role="alert"
          className="rounded-lg bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger-fg"
        >
          {state.message}
        </p>
      )}

      <Field label="Application name" name="name" required error={errors.name}>
        <input
          id="f-name"
          name="name"
          defaultValue={application?.name}
          required
          maxLength={200}
          placeholder="e.g. Field inspections app"
          className={inputClass}
          {...err("name")}
        />
      </Field>
      {lockedClientId && <input type="hidden" name="client_id" value={lockedClientId} />}
      <Field label="Client" name="client_id" required error={errors.client_id}>
        <select
          id="f-client_id"
          name={lockedClientId ? undefined : "client_id"}
          disabled={!!lockedClientId}
          defaultValue={application?.client_id ?? lockedClientId ?? ""}
          required
          className={inputClass}
          {...err("client_id")}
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type" name="app_type" error={errors.app_type}>
          <select
            id="f-app_type"
            name="app_type"
            defaultValue={application?.app_type ?? "web"}
            className={inputClass}
            {...err("app_type")}
          >
            {TYPE_ORDER.map((t) => (
              <option key={t} value={t}>
                {APP_TYPES[t].label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Status"
          name="status"
          error={errors.status}
          hint="Live covers production, run and BAU."
        >
          <select
            id="f-status"
            name="status"
            defaultValue={application?.status ?? "in_development"}
            className={inputClass}
            {...err("status")}
          >
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {APP_STATUSES[s].label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Live link" name="live_url" error={errors.live_url}>
        <input
          id="f-live_url"
          name="live_url"
          type="url"
          inputMode="url"
          placeholder="myapp.co.za"
          defaultValue={application?.live_url ?? ""}
          className={inputClass}
          {...err("live_url")}
        />
      </Field>
      <Field
        label="Code link"
        name="code_url"
        error={errors.code_url}
        hint="Where the code lives, e.g. GitHub."
      >
        <input
          id="f-code_url"
          name="code_url"
          type="url"
          inputMode="url"
          placeholder="github.com/you/app"
          defaultValue={application?.code_url ?? ""}
          className={inputClass}
          {...err("code_url")}
        />
      </Field>
      <Field label="Go-live date" name="go_live_date" error={errors.go_live_date}>
        <input
          id="f-go_live_date"
          name="go_live_date"
          type="date"
          defaultValue={application?.go_live_date ?? ""}
          className={inputClass}
          {...err("go_live_date")}
        />
      </Field>
      <Field label="Notes" name="notes" error={errors.notes}>
        <textarea
          id="f-notes"
          name="notes"
          rows={4}
          defaultValue={application?.notes ?? ""}
          className={cn(inputClass, "resize-y")}
          {...err("notes")}
        />
      </Field>

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("secondary")} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={buttonClass()} disabled={pending}>
          {pending ? "Saving…" : application ? "Save changes" : "Add application"}
        </button>
      </div>
    </form>
  );
}
