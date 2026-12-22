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
  display_status: InvoiceStatus;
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
