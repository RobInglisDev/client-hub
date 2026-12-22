/** Shapes and labels shared by the server and the browser. */

export type BadgeTone = "success" | "warning" | "danger" | "neutral" | "info";

export type ClientStatus = { code: string; label: string; badge: BadgeTone; sort_order: number };

export type Client = {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  status: string;
  notes: string | null;
};

export type ProjectStatus = "not_started" | "in_progress" | "on_hold" | "completed";

export type Project = {
  id: string;
  client_id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  budget: number | null;
  notes: string | null;
};

export type InvoiceStatus = "paid" | "pending" | "overdue";

export type Invoice = {
  id: string;
  invoice_number: string;
  project_id: string;
  client_id: string;
  issue_date: string;
  due_date: string;
  paid_date: string | null;
  total: number;
  notes: string | null;
  display_status: InvoiceStatus;
};

export type InvoiceLine = {
  id: string;
  invoice_id: string;
  position: number;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
};

export const PROJECT_STATUSES: Record<ProjectStatus, { label: string; badge: BadgeTone }> = {
  not_started: { label: "Not started", badge: "neutral" },
  in_progress: { label: "In progress", badge: "warning" },
  on_hold: { label: "On hold", badge: "neutral" },
  completed: { label: "Completed", badge: "success" },
};

export const INVOICE_STATUSES: Record<InvoiceStatus, { label: string; badge: BadgeTone }> = {
  paid: { label: "Paid", badge: "success" },
  pending: { label: "Pending", badge: "warning" },
  overdue: { label: "Overdue", badge: "danger" },
};

/** Today's date in South Africa as YYYY-MM-DD. */
export function todayISO() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Johannesburg" });
}

/** A YYYY-MM-DD date moved on by a number of days. */
export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Invoices are due this many days after they are issued, unless changed. */
export const PAYMENT_TERMS_DAYS = 30;
