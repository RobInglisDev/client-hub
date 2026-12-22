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
import { getAll } from "@/lib/data";
import { formatRand } from "@/lib/format";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  const { clients, projects, invoices, statusByCode } = await getAll();

  return (
    <>
      <PageHeader title="Clients" subtitle={`${clients.length} clients`} />
      <Card className="overflow-hidden">
        <CardHeader title="All clients" />
        {clients.length === 0 ? (
          <EmptyState
            title="No clients yet"
            body="Add your first client to start tracking projects and invoices."
          />
        ) : (
          <TableScroll>
            <table className="w-full border-separate border-spacing-0 [&_tbody_tr:last-child_td]:border-b-0">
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
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const status = statusByCode.get(c.status);
                  const projectCount = projects.filter((p) => p.client_id === c.id).length;
                  const billed = invoices
                    .filter((i) => i.client_id === c.id)
                    .reduce((t, i) => t + i.total, 0);
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-muted/50">
                      <th scope="row" className={`${tdStrong} text-left`}>
                        {c.company_name}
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
                      <td className={`${td} text-right`}>{projectCount}</td>
                      <td className={`${tdStrong} text-right`}>{formatRand(billed)}</td>
                      <td className={td}>
                        <Badge tone={status?.badge ?? "neutral"}>{status?.label ?? c.status}</Badge>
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
