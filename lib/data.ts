import "server-only";

import { connection } from "next/server";
import { db } from "@/lib/supabase";

export * from "@/lib/model";
import type { Client, ClientStatus, Invoice, Project } from "@/lib/model";

function fail(what: string, error: { message: string } | null): never {
  console.error(`Could not load ${what}:`, error?.message);
  throw new Error(`Could not load ${what}.`);
}

export async function getClientStatuses(): Promise<ClientStatus[]> {
  await connection();
  const { data, error } = await db()
    .from("client_statuses")
    .select("code, label, badge, sort_order")
    .eq("is_active", true)
    .order("sort_order");
  if (error || !data) fail("client statuses", error);
  return data as ClientStatus[];
}

export async function getClients(): Promise<Client[]> {
  await connection();
  const { data, error } = await db()
    .from("clients")
    .select("id, company_name, contact_name, email, phone, status, notes")
    .order("company_name");
  if (error || !data) fail("clients", error);
  return data as Client[];
}

export async function getProjects(): Promise<Project[]> {
  await connection();
  const { data, error } = await db()
    .from("projects")
    .select("id, client_id, name, status, due_date, budget, notes")
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error || !data) fail("projects", error);
  return (data as Project[]).map((p) => ({
    ...p,
    budget: p.budget === null ? null : Number(p.budget),
  }));
}

export async function getInvoices(): Promise<Invoice[]> {
  await connection();
  const { data, error } = await db()
    .from("invoice_overview")
    .select(
      "id, invoice_number, project_id, client_id, issue_date, due_date, paid_date, total, display_status",
    )
    .order("issue_date", { ascending: false })
    .order("invoice_number", { ascending: false });
  if (error || !data) fail("invoices", error);
  return (data as Invoice[]).map((i) => ({ ...i, total: Number(i.total) }));
}

/** Everything the screens need in one go, with lookups by id. */
export async function getAll() {
  const [statuses, clients, projects, invoices] = await Promise.all([
    getClientStatuses(),
    getClients(),
    getProjects(),
    getInvoices(),
  ]);
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const statusByCode = new Map(statuses.map((s) => [s.code, s]));
  return { statuses, clients, projects, invoices, clientById, projectById, statusByCode };
}
