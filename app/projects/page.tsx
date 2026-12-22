import { getAll } from "@/lib/data";
import { ProjectWorkspace } from "./project-workspace";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const { projects, clients, invoices, applications } = await getAll();

  const invoicedByProject: Record<string, number> = {};
  for (const i of invoices) {
    invoicedByProject[i.project_id] = (invoicedByProject[i.project_id] ?? 0) + i.total;
  }

  return (
    <ProjectWorkspace
      projects={projects}
      clients={clients.map((c) => ({ id: c.id, company_name: c.company_name }))}
      invoicedByProject={invoicedByProject}
      applications={applications.map((a) => ({ id: a.id, client_id: a.client_id, name: a.name }))}
    />
  );
}
