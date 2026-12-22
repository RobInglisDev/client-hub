import Link from "next/link";
import { FileText, FolderKanban, Users } from "lucide-react";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  MobileCard,
  MobileList,
  TableScroll,
  td,
  tdStrong,
  th,
} from "@/components/ui";
import { INVOICE_STATUSES, PROJECT_STATUSES, getAll } from "@/lib/data";
import { formatDate, formatRand } from "@/lib/format";

export const metadata = { title: "Dashboard" };

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  chip,
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof Users;
  chip: "green" | "amber";
}) {
  return (
    <Card className="flex flex-col gap-2.5 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span
          className={
            chip === "green"
              ? "flex size-9 items-center justify-center rounded-[9px] bg-chip-green text-primary"
              : "flex size-9 items-center justify-center rounded-[9px] bg-chip-amber text-accent-amber"
          }
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="text-[26px] font-bold tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </Card>
  );
}

export default async function DashboardPage() {
  const { clients, projects, invoices, applications, clientById } = await getAll();

  const sum = (status: string) =>
    invoices.filter((i) => i.display_status === status).reduce((t, i) => t + i.total, 0);
  const paid = sum("paid");
  const pending = sum("pending");
  const overdue = sum("overdue");
  const billed = paid + pending + overdue;
  const pct = (n: number) => (billed > 0 ? Math.round((n / billed) * 100) : 0);
  const outstandingCount = invoices.filter((i) => i.display_status !== "paid").length;
  const overdueCount = invoices.filter((i) => i.display_status === "overdue").length;
  const activeClients = clients.filter((c) => c.status === "active").length;
  const ongoing = projects.filter((p) => p.status === "in_progress");
  const recent = invoices.slice(0, 6);
  const liveApps = applications.filter((a) => a.status === "live").length;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="How the business is doing right now." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <section className="flex flex-col gap-2.5 rounded-card bg-hero p-5 text-hero-foreground shadow-hero sm:col-span-2 lg:col-span-1">
          <span className="text-sm font-medium text-hero-muted">Collected revenue</span>
          <p className="text-[28px] font-bold tracking-tight">{formatRand(paid)}</p>
          <div
            className="flex h-2 overflow-hidden rounded-full bg-hero-foreground/20"
            role="img"
            aria-label={`${pct(paid)}% paid, ${pct(pending)}% pending, ${pct(overdue)}% overdue`}
          >
            <span className="bg-bar-paid" style={{ width: `${pct(paid)}%` }} />
            <span className="bg-bar-pending" style={{ width: `${pct(pending)}%` }} />
            <span className="bg-bar-overdue" style={{ width: `${pct(overdue)}%` }} />
          </div>
          <p className="text-xs text-hero-muted">
            {pct(paid)}% paid · {pct(pending)}% pending · {pct(overdue)}% overdue
          </p>
        </section>
        <StatCard
          label="Outstanding"
          value={formatRand(pending + overdue)}
          sub={`${outstandingCount} unpaid, ${overdueCount} overdue`}
          icon={FileText}
          chip="amber"
        />
        <StatCard
          label="Ongoing projects"
          value={String(ongoing.length)}
          sub={`${projects.length} projects in total`}
          icon={FolderKanban}
          chip="green"
        />
        <StatCard
          label="Active clients"
          value={String(activeClients)}
          sub={`${clients.length} clients · ${liveApps} ${liveApps === 1 ? "app" : "apps"} live`}
          icon={Users}
          chip="green"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader
            title="Recent invoices"
            action={
              <Link
                href="/invoices"
                className="text-sm font-semibold text-primary hover:text-primary-hover"
              >
                View all
              </Link>
            }
          />
          {recent.length === 0 ? (
            <EmptyState title="No invoices yet" body="Invoices you create will show here." />
          ) : (
            <>
              <MobileList label="Recent invoices">
                {recent.map((i) => {
                  const st = INVOICE_STATUSES[i.display_status];
                  return (
                    <MobileCard
                      key={i.id}
                      title={i.invoice_number}
                      subtitle={clientById.get(i.client_id)?.company_name}
                      href={`/invoices/${i.id}`}
                      badge={<Badge tone={st.badge}>{st.label}</Badge>}
                      fields={[
                        { label: "Amount", value: formatRand(i.total) },
                        { label: "Due", value: formatDate(i.due_date) },
                      ]}
                    />
                  );
                })}
              </MobileList>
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
                        Due
                      </th>
                      <th scope="col" className={`${th} text-right`}>
                        Amount
                      </th>
                      <th scope="col" className={th}>
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((i) => {
                      const s = INVOICE_STATUSES[i.display_status];
                      return (
                        <tr key={i.id}>
                          <td className={tdStrong}>
                            <Link
                              href={`/invoices/${i.id}`}
                              className="rounded outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              {i.invoice_number}
                            </Link>
                          </td>
                          <td className={td}>{clientById.get(i.client_id)?.company_name}</td>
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
            </>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Projects in progress"
            action={
              <Link
                href="/projects"
                className="text-sm font-semibold text-primary hover:text-primary-hover"
              >
                View all
              </Link>
            }
          />
          {ongoing.length === 0 ? (
            <EmptyState title="Nothing in progress" body="Projects you start will show here." />
          ) : (
            <ul className="divide-y">
              {ongoing.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {clientById.get(p.client_id)?.company_name} · due {formatDate(p.due_date)}
                    </p>
                  </div>
                  <Badge tone={PROJECT_STATUSES[p.status].badge}>
                    {PROJECT_STATUSES[p.status].label}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
