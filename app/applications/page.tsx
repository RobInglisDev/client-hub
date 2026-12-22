import { getAll } from "@/lib/data";
import { one, safeBack } from "@/lib/nav";
import { ApplicationWorkspace, type ApplicationPanel } from "./application-workspace";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ applications, clients, projects }, params] = await Promise.all([getAll(), searchParams]);

  // Links from other screens: ?open=<id> or ?new=1&client=<id>, with &back=<where to return>.
  const open = one(params.open);
  const initialPanel: ApplicationPanel =
    open && applications.some((a) => a.id === open)
      ? { kind: "view", id: open }
      : one(params.new)
        ? { kind: "add", clientId: one(params.client) }
        : null;

  return (
    <ApplicationWorkspace
      applications={applications}
      clients={clients.map((c) => ({ id: c.id, company_name: c.company_name }))}
      projects={projects
        .filter((p) => p.application_id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          application_id: p.application_id as string,
          status: p.status,
          stage: p.stage,
          due_date: p.due_date,
        }))}
      initialPanel={initialPanel}
      back={initialPanel ? safeBack(params.back) : undefined}
    />
  );
}
