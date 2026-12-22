import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  TableScroll,
  td,
  tdStrong,
  th,
} from "@/components/ui";
import { INVOICE_STATUSES, getAll } from "@/lib/data";
import { formatDate, formatRand } from "@/lib/format";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const { invoices, clientById, projectById } = await getAll();
  const outstanding = invoices
    .filter((i) => i.display_status !== "paid")
    .reduce((t, i) => t + i.total, 0);

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle={`${invoices.length} invoices · ${formatRand(outstanding)} outstanding`}
      />
      <Card className="overflow-hidden">
        <CardHeader title="All invoices" />
        {invoices.length === 0 ? (
          <EmptyState
            title="No invoices yet"
            body="Invoices belong to a project. Create a project first, then invoice it."
          />
        ) : (
          <TableScroll>
            <table className="w-full border-separate border-spacing-0 [&_tbody_tr:last-child_td]:border-b-0">
              <thead>
                <tr>
                  <th scope="col" className={th}>
                    Invoice
                  </th>
                  <th scope="col" className={th}>
                    Client
                  </th>
                  <th scope="col" className={th}>
                    Project
                  </th>
                  <th scope="col" className={th}>
                    Issued
                  </th>
                  <th scope="col" className={th}>
                    Due
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Total
                  </th>
                  <th scope="col" className={th}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => {
                  const s = INVOICE_STATUSES[i.display_status];
                  return (
                    <tr key={i.id} className="transition-colors hover:bg-muted/50">
                      <th scope="row" className={`${tdStrong} text-left`}>
                        {i.invoice_number}
                      </th>
                      <td className={td}>{clientById.get(i.client_id)?.company_name}</td>
                      <td className={td}>{projectById.get(i.project_id)?.name}</td>
                      <td className={td}>{formatDate(i.issue_date)}</td>
                      <td className={td}>{formatDate(i.due_date)}</td>
                      <td className={`${tdStrong} text-right`}>{formatRand(i.total)}</td>
                      <td className={td}>
                        <Badge tone={s.badge}>{s.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Card>
    </>
  );
}
