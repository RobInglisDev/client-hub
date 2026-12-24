import "server-only";

import { connection } from "next/server";
import type { BusinessProfile } from "@/lib/business";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/supabase";

export * from "@/lib/model";
import type { Application, Client, ClientStatus, Invoice, InvoiceLine, Project } from "@/lib/model";

function fail(what: string, error: { message: string } | null): never {
  console.error(`Could not load ${what}:`, error?.message);
  throw new Error(`Could not load ${what}.`);
}

export async function getClientStatuses(): Promise<ClientStatus[]> {
  await connection();
  await requireMember();
  const { data, error } = await (
    await db()
  )
    .from("client_statuses")
    .select("code, label, badge, sort_order")
    .eq("is_active", true)
    .order("sort_order");
  if (error || !data) fail("client statuses", error);
  return data as ClientStatus[];
}

export async function getClients(): Promise<Client[]> {
  await connection();
  await requireMember();
  const { data, error } = await (
    await db()
  )
    .from("clients")
    .select("id, company_name, contact_name, email, phone, status, notes, billing_address")
    .order("company_name");
  if (error || !data) fail("clients", error);
  return data as Client[];
}

export async function getProjects(): Promise<Project[]> {
  await connection();
  await requireMember();
  const { data, error } = await (
    await db()
  )
    .from("projects")
    .select("id, client_id, name, status, due_date, budget, notes, application_id, stage")
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error || !data) fail("projects", error);
  return (data as Project[]).map((p) => ({
    ...p,
    budget: p.budget === null ? null : Number(p.budget),
  }));
}

export async function getApplications(): Promise<Application[]> {
  await connection();
  await requireMember();
  const { data, error } = await (
    await db()
  )
    .from("applications")
    .select("id, client_id, name, app_type, status, live_url, code_url, go_live_date, notes")
    .order("name");
  if (error || !data) fail("applications", error);
  return data as Application[];
}

export async function getInvoices(): Promise<Invoice[]> {
  await connection();
  await requireMember();
  const { data, error } = await (
    await db()
  )
    .from("invoice_overview")
    .select(
      "id, invoice_number, project_id, client_id, issue_date, due_date, paid_date, total, notes, client_reference, subtotal, deduction_label, deduction_kind, deduction_value, deduction_amount, display_status",
    )
    .order("issue_date", { ascending: false })
    .order("invoice_number", { ascending: false });
  if (error || !data) fail("invoices", error);
  return (data as Invoice[]).map(numericInvoice);
}

/** Everything the screens need in one go, with lookups by id. */
export async function getAll() {
  const [statuses, clients, projects, invoices, applications] = await Promise.all([
    getClientStatuses(),
    getClients(),
    getProjects(),
    getInvoices(),
    getApplications(),
  ]);
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const statusByCode = new Map(statuses.map((s) => [s.code, s]));
  const applicationById = new Map(applications.map((a) => [a.id, a]));
  return {
    statuses,
    clients,
    projects,
    invoices,
    applications,
    clientById,
    projectById,
    applicationById,
    statusByCode,
  };
}

export async function getInvoiceLines(invoiceIds?: string[]): Promise<InvoiceLine[]> {
  await connection();
  await requireMember();
  let q = (await db())
    .from("invoice_lines")
    .select("id, invoice_id, position, description, detail, quantity, unit_price, amount")
    .order("position");
  if (invoiceIds) q = q.in("invoice_id", invoiceIds);
  const { data, error } = await q;
  if (error || !data) fail("invoice lines", error);
  return (data as InvoiceLine[]).map((l) => ({
    ...l,
    quantity: Number(l.quantity),
    unit_price: Number(l.unit_price),
    amount: Number(l.amount),
  }));
}

/** Postgres numerics arrive as strings; turn the money fields into numbers. */
function numericInvoice(i: Invoice): Invoice {
  return {
    ...i,
    total: Number(i.total),
    subtotal: Number(i.subtotal),
    deduction_amount: Number(i.deduction_amount),
    deduction_value: i.deduction_value == null ? null : Number(i.deduction_value),
  };
}

/** Rob's business details for invoices, or null if they haven't been entered. */
export async function getBusinessProfile(): Promise<BusinessProfile | null> {
  await connection();
  await requireMember();
  const { data, error } = await (
    await db()
  )
    .from("business_profile")
    .select("name, address, phone, email, bank_name, account_name, account_number, branch_code")
    .maybeSingle();
  if (error) fail("business details", error);
  return (data as BusinessProfile | null) ?? null;
}

/** One invoice with its lines, project and client, or null if it doesn't exist. */
export async function getInvoiceDetail(id: string) {
  await connection();
  await requireMember();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await (
    await db()
  )
    .from("invoice_overview")
    .select(
      "id, invoice_number, project_id, client_id, issue_date, due_date, paid_date, total, notes, client_reference, subtotal, deduction_label, deduction_kind, deduction_value, deduction_amount, display_status",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) fail("invoice", error);
  if (!data) return null;
  const invoice = numericInvoice(data as Invoice);

  const [lines, client, project] = await Promise.all([
    getInvoiceLines([id]),
    (await db())
      .from("clients")
      .select("id, company_name, contact_name, email, phone, status, notes, billing_address")
      .eq("id", invoice.client_id)
      .maybeSingle(),
    invoice.project_id
      ? (await db())
          .from("projects")
          .select("id, client_id, name, status, due_date, budget, notes, application_id, stage")
          .eq("id", invoice.project_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (client.error) fail("invoice client", client.error);
  if (project.error) fail("invoice project", project.error);
  return {
    invoice,
    lines,
    client: client.data as Client | null,
    project: project.data as Project | null,
  };
}
