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
  billing_address: string | null;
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
  application_id: string | null;
  stage: ProjectStage;
};

export type ProjectStage = "design" | "build" | "test" | "deploy" | "hypercare" | "done";

export type AppType = "web" | "phone" | "other";
export type AppStatus = "in_development" | "live" | "retired";

export type Application = {
  id: string;
  client_id: string;
  name: string;
  app_type: AppType;
  status: AppStatus;
  live_url: string | null;
  code_url: string | null;
  go_live_date: string | null;
  notes: string | null;
};

export type InvoiceStatus = "paid" | "pending" | "overdue";

/** An optional deduction, such as a venue commission: a percentage of the subtotal or a rand amount. */
export type DeductionKind = "percent" | "amount";

export type Invoice = {
  id: string;
  invoice_number: string;
  project_id: string | null;
  client_id: string;
  issue_date: string;
  due_date: string;
  paid_date: string | null;
  total: number;
  notes: string | null;
  client_reference: string | null;
  subtotal: number;
  deduction_label: string | null;
  deduction_kind: DeductionKind | null;
  deduction_value: number | null;
  deduction_amount: number;
  display_status: InvoiceStatus;
};

export type InvoiceLine = {
  id: string;
  invoice_id: string;
  position: number;
  description: string;
  detail: string | null;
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

export const PROJECT_STAGES: Record<ProjectStage, { label: string }> = {
  design: { label: "Design" },
  build: { label: "Build" },
  test: { label: "Test" },
  deploy: { label: "Deploy" },
  hypercare: { label: "Hypercare" },
  done: { label: "Done" },
};

export const APP_STATUSES: Record<AppStatus, { label: string; badge: BadgeTone }> = {
  in_development: { label: "In development", badge: "info" },
  live: { label: "Live", badge: "success" },
  retired: { label: "Retired", badge: "neutral" },
};

export const APP_TYPES: Record<AppType, { label: string }> = {
  web: { label: "Web" },
  phone: { label: "Phone" },
  other: { label: "Other" },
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
