import { APP_STATUSES, APP_TYPES, getAll, INVOICE_STATUSES, PROJECT_STATUSES } from "@/lib/data";
import { one } from "@/lib/nav";
import {
  ClientDirectory,
  type ClientTab,
  type DirectoryApplication,
  type DirectoryInvoice,
  type DirectoryProject,
} from "./client-directory";

export const metadata = { title: "Clients" };

const TABS: ClientTab[] = ["projects", "applications", "invoices"];

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ clients, statuses, projects, invoices, applications, projectById }, params] =
    await Promise.all([getAll(), searchParams]);
  // Links back from other screens: ?open=<client id>&tab=projects|applications|invoices
  const open = one(params.open);
  const tab = one(params.tab) as ClientTab | undefined;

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
    project_name: i.project_id ? (projectById.get(i.project_id)?.name ?? null) : null,
    due_date: i.due_date,
    total: i.total,
    status: { code: i.display_status, ...INVOICE_STATUSES[i.display_status] },
  }));

  const directoryApplications: DirectoryApplication[] = applications.map((a) => ({
    id: a.id,
    client_id: a.client_id,
    name: a.name,
    type_label: APP_TYPES[a.app_type].label,
    status: APP_STATUSES[a.status],
  }));

  return (
    <ClientDirectory
      clients={clients}
      statuses={statuses}
      projects={directoryProjects}
      invoices={directoryInvoices}
      applications={directoryApplications}
      initialOpen={clients.some((c) => c.id === open) ? open : undefined}
      initialTab={tab && TABS.includes(tab) ? tab : undefined}
    />
  );
}
