import { getAll, getInvoiceLines } from "@/lib/data";
import { one, safeBack } from "@/lib/nav";
import { InvoiceWorkspace, type InvoicePanel } from "./invoice-workspace";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ invoices, projects, clients }, lines, params] = await Promise.all([
    getAll(),
    getInvoiceLines(),
    searchParams,
  ]);

  // Links from other screens: ?new=1&client=..&project=.. or ?edit=<id>, with &back=<where to return>.
  const edit = one(params.edit);
  const initialPanel: InvoicePanel =
    edit && invoices.some((i) => i.id === edit)
      ? { kind: "edit", id: edit }
      : one(params.new)
        ? { kind: "add", preset: { clientId: one(params.client), projectId: one(params.project) } }
        : null;

  return (
    <InvoiceWorkspace
      invoices={invoices}
      lines={lines}
      projects={projects.map((p) => ({ id: p.id, name: p.name, client_id: p.client_id }))}
      clients={clients.map((c) => ({ id: c.id, company_name: c.company_name }))}
      initialPanel={initialPanel}
      back={initialPanel ? safeBack(params.back) : undefined}
    />
  );
}
