import { INVOICE_STATUSES, getAll } from "@/lib/data";
import { one, safeBack } from "@/lib/nav";
import { ProjectWorkspace, type ProjectPanel } from "./project-workspace";

export const metadata = { title: "Projects" };

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ projects, clients, invoices, applications }, params] = await Promise.all([
    getAll(),
    searchParams,
  ]);

  const invoicedByProject: Record<string, number> = {};
  for (const i of invoices) {
    if (!i.project_id) continue;
    invoicedByProject[i.project_id] = (invoicedByProject[i.project_id] ?? 0) + i.total;
  }

  // Links from other screens: ?open=<id>, ?edit=<id> or ?new=1&client=..&app=.., with &back=<where to return>.
  const known = (id?: string) => (id && projects.some((p) => p.id === id) ? id : undefined);
  const open = known(one(params.open));
  const edit = known(one(params.edit));
  const initialPanel: ProjectPanel = open
    ? { kind: "view", id: open }
    : edit
      ? { kind: "edit", id: edit }
      : one(params.new)
        ? { kind: "add", preset: { clientId: one(params.client), applicationId: one(params.app) } }
        : null;

  return (
    <ProjectWorkspace
      projects={projects}
      clients={clients.map((c) => ({ id: c.id, company_name: c.company_name }))}
      invoicedByProject={invoicedByProject}
      applications={applications.map((a) => ({ id: a.id, client_id: a.client_id, name: a.name }))}
      invoices={invoices
        .filter((i) => i.project_id)
        .map((i) => ({
          id: i.id,
          project_id: i.project_id as string,
          invoice_number: i.invoice_number,
          due_date: i.due_date,
          total: i.total,
          status: INVOICE_STATUSES[i.display_status],
        }))}
      initialPanel={initialPanel}
      back={initialPanel ? safeBack(params.back) : undefined}
    />
  );
}
