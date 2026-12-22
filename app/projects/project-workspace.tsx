"use client";

import { useActionState, useMemo, useOptimistic, useState, useTransition } from "react";
import {
  ArrowRight,
  CalendarDays,
  Columns3,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
} from "lucide-react";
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
import {
  PROJECT_STAGES,
  PROJECT_STATUSES,
  type Project,
  type ProjectStage,
  type ProjectStatus,
} from "@/lib/model";
import { formatDate, formatRand } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteProject, saveProject, setProjectStatus, type ProjectFormState } from "./actions";

type ClientOption = { id: string; company_name: string };
type AppOption = { id: string; client_id: string; name: string };
type Panel = { kind: "add" } | { kind: "edit"; id: string } | null;
type View = "table" | "board";

const ORDER: ProjectStatus[] = ["not_started", "in_progress", "on_hold", "completed"];
const STAGE_ORDER: ProjectStage[] = ["design", "build", "test", "deploy", "hypercare", "done"];

export function ProjectWorkspace({
  projects,
  clients,
  invoicedByProject,
  applications,
}: {
  projects: Project[];
  clients: ClientOption[];
  invoicedByProject: Record<string, number>;
  applications: AppOption[];
}) {
  const [view, setView] = useState<View>("table");
  const [query, setQuery] = useState("");
  const [clientFilter, setClientFilter] = useState("all");
  const [panel, setPanel] = useState<Panel>(null);
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const [notice, setNotice] = useNotice();
  const [, startTransition] = useTransition();

  // Moves on the board show at once, then settle when the server answers.
  const [shown, moveShown] = useOptimistic(
    projects,
    (list: Project[], move: { id: string; status: ProjectStatus }) =>
      list.map((p) => (p.id === move.id ? { ...p, status: move.status } : p)),
  );

  const clientName = useMemo(() => new Map(clients.map((c) => [c.id, c.company_name])), [clients]);
  const appName = useMemo(() => new Map(applications.map((a) => [a.id, a.name])), [applications]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shown.filter((p) => {
      if (clientFilter !== "all" && p.client_id !== clientFilter) return false;
      if (!q) return true;
      return [
        p.name,
        clientName.get(p.client_id) ?? "",
        p.application_id ? (appName.get(p.application_id) ?? "") : "",
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [shown, query, clientFilter, clientName, appName]);

  function move(project: Project, status: ProjectStatus) {
    if (project.status === status) return;
    startTransition(async () => {
      moveShown({ id: project.id, status });
      const result = await setProjectStatus(project.id, status);
      setNotice(
        result.ok
          ? { text: `${project.name} moved to ${PROJECT_STATUSES[status].label}.`, tone: "ok" }
          : { text: result.message, tone: "error" },
      );
    });
  }

  function menuItems(p: Project): RowMenuItem[] {
    return [
      { label: "Edit", icon: Pencil, onSelect: () => setPanel({ kind: "edit", id: p.id }) },
      ...ORDER.filter((s) => s !== p.status).map((s) => ({
        label: `Move to ${PROJECT_STATUSES[s].label}`,
        icon: ArrowRight,
        onSelect: () => move(p, s),
      })),
      { label: "Delete", icon: Trash2, danger: true, onSelect: () => setToDelete(p) },
    ];
  }

  const editing = panel?.kind === "edit" ? projects.find((p) => p.id === panel.id) : undefined;
  const inProgress = shown.filter((p) => p.status === "in_progress").length;
  const filtering = query.trim() !== "" || clientFilter !== "all";

  const addButton = (
    <button
      type="button"
      className={buttonClass()}
      onClick={() => setPanel({ kind: "add" })}
      disabled={clients.length === 0}
    >
      <Plus className="size-4" aria-hidden="true" />
      Add project
    </button>
  );

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} ${projects.length === 1 ? "project" : "projects"} · ${inProgress} in progress`}
      >
        {addButton}
      </PageHeader>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block sm:max-w-xs sm:flex-1">
          <span className="sr-only">Search projects</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search project, client or app"
            className={cn(inputClass, "pl-9")}
          />
        </label>
        <label className="sm:w-56">
          <span className="sr-only">Filter by client</span>
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className={inputClass}
          >
            <option value="all">All clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company_name}
              </option>
            ))}
          </select>
        </label>
        <div
          role="group"
          aria-label="View"
          className="flex rounded-lg border bg-card p-1 sm:ml-auto"
        >
          {(
            [
              { id: "table", label: "Table", icon: Table2 },
              { id: "board", label: "Board", icon: Columns3 },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                "flex min-h-9 flex-1 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary",
                view === id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {projects.length === 0 ? (
        <Card>
          <EmptyState
            title="No projects yet"
            body={
              clients.length === 0
                ? "Add a client first, then you can add their projects here."
                : "Add your first project to start tracking work and invoicing it."
            }
            action={clients.length > 0 ? addButton : undefined}
          />
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            title="No projects match"
            body="Try a different search or client."
            action={
              filtering ? (
                <button
                  type="button"
                  className={buttonClass("secondary")}
                  onClick={() => {
                    setQuery("");
                    setClientFilter("all");
                  }}
                >
                  Clear search and filter
                </button>
              ) : undefined
            }
          />
        </Card>
      ) : view === "table" ? (
        <Card className="overflow-hidden">
          <CardHeader title="All projects" />
          <MobileList label="Projects">
            {visible.map((p) => (
              <MobileCard
                key={p.id}
                title={p.name}
                subtitle={clientName.get(p.client_id) ?? "Unknown client"}
                onOpen={() => setPanel({ kind: "edit", id: p.id })}
                badge={
                  <Badge tone={PROJECT_STATUSES[p.status].badge}>
                    {PROJECT_STATUSES[p.status].label}
                  </Badge>
                }
                menu={<RowMenu label={p.name} items={menuItems(p)} />}
                fields={[
                  { label: "Stage", value: PROJECT_STAGES[p.stage].label },
                  { label: "Due", value: formatDate(p.due_date) },
                  {
                    label: "Budget",
                    value: p.budget === null ? "None" : formatRand(p.budget),
                  },
                  { label: "Invoiced", value: formatRand(invoicedByProject[p.id] ?? 0) },
                  {
                    label: "Application",
                    value: p.application_id ? (appName.get(p.application_id) ?? "None") : "None",
                    wide: true,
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
                    Project
                  </th>
                  <th scope="col" className={th}>
                    Client
                  </th>
                  <th scope="col" className={th}>
                    Application
                  </th>
                  <th scope="col" className={th}>
                    Stage
                  </th>
                  <th scope="col" className={th}>
                    Due
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Budget
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Invoiced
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
                {visible.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-muted/50">
                    <th scope="row" className={`${tdStrong} text-left`}>
                      <button
                        type="button"
                        onClick={() => setPanel({ kind: "edit", id: p.id })}
                        className="rounded text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {p.name}
                      </button>
                    </th>
                    <td className={td}>{clientName.get(p.client_id) ?? "Unknown"}</td>
                    <td className={td}>
                      {p.application_id ? (appName.get(p.application_id) ?? "None") : "None"}
                    </td>
                    <td className={td}>{PROJECT_STAGES[p.stage].label}</td>
                    <td className={td}>{formatDate(p.due_date)}</td>
                    <td className={`${tdStrong} text-right`}>
                      {p.budget === null ? "None" : formatRand(p.budget)}
                    </td>
                    <td className={`${td} text-right`}>
                      {formatRand(invoicedByProject[p.id] ?? 0)}
                    </td>
                    <td className={td}>
                      <Badge tone={PROJECT_STATUSES[p.status].badge}>
                        {PROJECT_STATUSES[p.status].label}
                      </Badge>
                    </td>
                    <td className={`${td} py-1 text-right`}>
                      <RowMenu label={p.name} items={menuItems(p)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </Card>
      ) : (
        <Board
          projects={visible}
          clientName={clientName}
          appName={appName}
          onMove={move}
          onOpen={(p) => setPanel({ kind: "edit", id: p.id })}
          menuItems={menuItems}
        />
      )}

      <Sheet
        open={panel?.kind === "add" || (panel?.kind === "edit" && !!editing)}
        onClose={() => setPanel(null)}
        title={panel?.kind === "edit" ? "Edit project" : "Add project"}
        description={panel?.kind === "edit" ? editing?.name : "Fields marked * are required."}
      >
        {(panel?.kind === "add" || panel?.kind === "edit") && (
          <ProjectForm
            key={panel.kind === "edit" ? panel.id : "new"}
            project={editing}
            clients={clients}
            applications={applications}
            defaultClientId={clientFilter !== "all" ? clientFilter : undefined}
            onCancel={() => setPanel(null)}
            onSaved={(message) => {
              setPanel(null);
              setNotice({ text: message, tone: "ok" });
            }}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete ${toDelete?.name ?? "project"}?`}
        body="This removes the project for good. Projects with invoices can't be deleted; mark them Completed instead."
        confirmLabel="Delete project"
        pendingLabel="Deleting…"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteProject(toDelete.id);
          setToDelete(null);
          setPanel(null);
          setNotice({ text: result.message, tone: result.ok ? "ok" : "error" });
        }}
      />
    </>
  );
}

function Board({
  projects,
  clientName,
  appName,
  onMove,
  onOpen,
  menuItems,
}: {
  projects: Project[];
  clientName: Map<string, string>;
  appName: Map<string, string>;
  onMove: (p: Project, status: ProjectStatus) => void;
  onOpen: (p: Project) => void;
  menuItems: (p: Project) => RowMenuItem[];
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<ProjectStatus | null>(null);

  return (
    <div className="relative pb-2 lg:overflow-x-auto">
      <p className="mb-3 text-xs text-muted-foreground">
        <span className="hidden md:inline">
          Drag a card to another column, or use its ⋯ menu to move it.
        </span>
        <span className="md:hidden">Use a card&apos;s ⋯ menu to move it to another column.</span>
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:min-w-[880px] lg:grid-cols-4">
        {ORDER.map((status) => {
          const items = projects.filter((p) => p.status === status);
          const meta = PROJECT_STATUSES[status];
          return (
            <section
              key={status}
              aria-label={meta.label}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                setOver(status);
              }}
              onDragLeave={() => setOver((o) => (o === status ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const p = projects.find((x) => x.id === dragId);
                setDragId(null);
                setOver(null);
                if (p) onMove(p, status);
              }}
              className={cn(
                "flex flex-col gap-3 md:min-h-64 rounded-card border bg-muted/50 p-3 transition-colors",
                over === status && "border-primary bg-chip-green/40",
              )}
            >
              <header className="flex items-center justify-between px-1">
                <h2 className="text-sm font-bold">{meta.label}</h2>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {items.length}
                </span>
              </header>
              {items.length === 0 && (
                <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                  Nothing here
                </p>
              )}
              {items.map((p) => (
                <article
                  key={p.id}
                  draggable
                  onDragStart={(e) => {
                    setDragId(p.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", p.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOver(null);
                  }}
                  className={cn(
                    "cursor-grab rounded-lg border bg-card p-3 shadow-card active:cursor-grabbing",
                    dragId === p.id && "opacity-50",
                  )}
                >
                  <div className="flex items-start justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onOpen(p)}
                      className="min-w-0 rounded text-left text-sm font-semibold outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {p.name}
                    </button>
                    <div className="-mt-2 -mr-2 shrink-0">
                      <RowMenu label={p.name} items={menuItems(p)} />
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {clientName.get(p.client_id) ?? "Unknown client"}
                    {p.application_id && appName.get(p.application_id)
                      ? ` · ${appName.get(p.application_id)}`
                      : ""}
                  </p>
                  <p className="mt-2 inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    {PROJECT_STAGES[p.stage].label}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {formatDate(p.due_date)}
                    </span>
                    {p.budget !== null && (
                      <span className="font-semibold">{formatRand(p.budget)}</span>
                    )}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ProjectForm({
  project,
  clients,
  applications,
  defaultClientId,
  onCancel,
  onSaved,
}: {
  project?: Project;
  clients: ClientOption[];
  applications: AppOption[];
  defaultClientId?: string;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [state, action, pending] = useActionState(
    async (prev: ProjectFormState, formData: FormData) => {
      const result = await saveProject(prev, formData);
      if (result.ok) onSaved(result.message ?? "Saved.");
      return result;
    },
    { ok: false },
  );
  const errors = state.fieldErrors ?? {};
  const err = (name: keyof typeof errors) => errorProps(name, errors[name]);
  const [clientId, setClientId] = useState(project?.client_id ?? defaultClientId ?? "");
  const [appId, setAppId] = useState(project?.application_id ?? "");
  const clientApps = applications.filter((a) => a.client_id === clientId);

  return (
    <form onSubmit={submitWithoutReset(action)} noValidate className="flex flex-col gap-4">
      {project && <input type="hidden" name="id" value={project.id} />}

      {state.message && !state.ok && (
        <p
          role="alert"
          className="rounded-lg bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger-fg"
        >
          {state.message}
        </p>
      )}

      <Field label="Project name" name="name" required error={errors.name}>
        <input
          id="f-name"
          name="name"
          defaultValue={project?.name}
          required
          maxLength={200}
          className={inputClass}
          {...err("name")}
        />
      </Field>
      <Field label="Client" name="client_id" required error={errors.client_id}>
        <select
          id="f-client_id"
          name="client_id"
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value);
            setAppId("");
          }}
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
      <Field
        label="Application"
        name="application_id"
        error={errors.application_id}
        hint={
          !clientId
            ? "Choose a client first."
            : clientApps.length === 0
              ? "This client has no applications yet. Add one on the Applications page."
              : "The application this project creates or changes. Optional."
        }
      >
        <select
          id="f-application_id"
          name="application_id"
          value={appId}
          onChange={(e) => setAppId(e.target.value)}
          disabled={!clientId}
          className={inputClass}
          {...err("application_id")}
        >
          <option value="">None</option>
          {clientApps.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Stage" name="stage" error={errors.stage}>
          <select
            id="f-stage"
            name="stage"
            defaultValue={project?.stage ?? "design"}
            className={inputClass}
            {...err("stage")}
          >
            {STAGE_ORDER.map((s) => (
              <option key={s} value={s}>
                {PROJECT_STAGES[s].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" name="status" error={errors.status}>
          <select
            id="f-status"
            name="status"
            defaultValue={project?.status ?? "not_started"}
            className={inputClass}
            {...err("status")}
          >
            {ORDER.map((s) => (
              <option key={s} value={s}>
                {PROJECT_STATUSES[s].label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Due date" name="due_date" error={errors.due_date}>
          <input
            id="f-due_date"
            name="due_date"
            type="date"
            defaultValue={project?.due_date ?? ""}
            className={inputClass}
            {...err("due_date")}
          />
        </Field>
        <Field label="Budget (R)" name="budget" error={errors.budget}>
          <input
            id="f-budget"
            name="budget"
            inputMode="decimal"
            placeholder="8500"
            defaultValue={project?.budget ?? ""}
            className={inputClass}
            {...err("budget")}
          />
        </Field>
      </div>
      <Field label="Notes" name="notes" error={errors.notes}>
        <textarea
          id="f-notes"
          name="notes"
          rows={4}
          defaultValue={project?.notes ?? ""}
          className={cn(inputClass, "resize-y")}
          {...err("notes")}
        />
      </Field>

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className={buttonClass("secondary")} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={buttonClass()} disabled={pending}>
          {pending ? "Saving…" : project ? "Save changes" : "Add project"}
        </button>
      </div>
    </form>
  );
}
