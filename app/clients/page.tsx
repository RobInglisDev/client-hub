import { getAll, INVOICE_STATUSES, PROJECT_STATUSES } from "@/lib/data";
import { ClientDirectory, type DirectoryInvoice, type DirectoryProject } from "./client-directory";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  const { clients, statuses, projects, invoices, projectById } = await getAll();

  const directoryProjects: DirectoryProject[] = projects.map((p) => ({
    id: p.id,
    client_id: p.client_id,
    name: p.name,
    due_date: p.due_date,
    budget: p.budget,
    status: { code: p.status, ...PROJECT_STATUSES[p.status] },
  }));

  const directoryInvoices: DirectoryInvoice[] = invoices.map((i) => ({
    id: i.id,
    client_id: i.client_id,
    invoice_number: i.invoice_number,
    project_name: projectById.get(i.project_id)?.name ?? "Unknown project",
    due_date: i.due_date,
    total: i.total,
    status: { code: i.display_status, ...INVOICE_STATUSES[i.display_status] },
  }));

  return (
    <ClientDirectory
      clients={clients}
      statuses={statuses}
      projects={directoryProjects}
      invoices={directoryInvoices}
    />
  );
}
