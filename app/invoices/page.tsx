import { getAll, getInvoiceLines } from "@/lib/data";
import { InvoiceWorkspace } from "./invoice-workspace";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const [{ invoices, projects, clientById }, lines] = await Promise.all([
    getAll(),
    getInvoiceLines(),
  ]);

  return (
    <InvoiceWorkspace
      invoices={invoices}
      lines={lines}
      projects={projects.map((p) => ({
        id: p.id,
        name: p.name,
        client_id: p.client_id,
        client_name: clientById.get(p.client_id)?.company_name ?? "Unknown client",
      }))}
    />
  );
}
