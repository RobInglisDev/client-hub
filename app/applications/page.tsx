import { getAll } from "@/lib/data";
import { ApplicationWorkspace } from "./application-workspace";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string | string[] }>;
}) {
  const [{ applications, clients, projects }, params] = await Promise.all([getAll(), searchParams]);
  const open = typeof params.open === "string" ? params.open : undefined;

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
      initialOpen={applications.some((a) => a.id === open) ? open : undefined}
    />
  );
}
