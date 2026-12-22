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
import { PROJECT_STATUSES, getAll } from "@/lib/data";
import { formatDate, formatRand } from "@/lib/format";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const { projects, clientById } = await getAll();
  const inProgress = projects.filter((p) => p.status === "in_progress").length;

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} projects · ${inProgress} in progress`}
      />
      <Card className="overflow-hidden">
        <CardHeader title="All projects" />
        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            body="Projects belong to a client. Add a client first, then a project."
          />
        ) : (
          <TableScroll>
            <table className="w-full border-separate border-spacing-0 [&_tbody_tr:last-child_td]:border-b-0">
              <thead>
                <tr>
                  <th scope="col" className={th}>
                    Project
                  </th>
                  <th scope="col" className={th}>
                    Client
                  </th>
                  <th scope="col" className={th}>
                    Due
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Budget
                  </th>
                  <th scope="col" className={th}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => {
                  const s = PROJECT_STATUSES[p.status];
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-muted/50">
                      <th scope="row" className={`${tdStrong} text-left`}>
                        {p.name}
                      </th>
                      <td className={td}>{clientById.get(p.client_id)?.company_name}</td>
                      <td className={td}>{formatDate(p.due_date)}</td>
                      <td className={`${tdStrong} text-right`}>
                        {p.budget === null ? "None" : formatRand(p.budget)}
                      </td>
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
