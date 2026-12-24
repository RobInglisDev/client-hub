"use server";

import { revalidatePath } from "next/cache";
import { todayISO } from "@/lib/model";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/supabase";

/*
  Invoice create, edit, delete and paid/unpaid.
  No VAT. The database works out the subtotal (sum of the lines), any deduction (such as a venue
  commission) and the total due.
  Every invoice has a client; the project is optional. With a project, the database takes the
  client from the project. Numbers are given by the database.
*/

export type InvoiceLineInput = {
  description: string;
  detail: string;
  quantity: string;
  unit_price: string;
};

export type InvoiceInput = {
  id?: string;
  client_id: string;
  project_id: string;
  issue_date: string;
  due_date: string;
  notes: string;
  client_reference: string;
  /** Optional deduction such as a venue commission. Leave value empty for none. */
  deduction_label: string;
  deduction_kind: "percent" | "amount";
  deduction_value: string;
  lines: InvoiceLineInput[];
};

export type InvoiceResult = {
  ok: boolean;
  message: string;
  id?: string;
  fieldErrors?: Partial<
    Record<
      | "client_id"
      | "project_id"
      | "issue_date"
      | "due_date"
      | "lines"
      | "deduction_label"
      | "deduction_value",
      string
    >
  >;
  lineErrors?: Record<number, string>;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function refresh() {
  revalidatePath("/invoices", "layout");
  revalidatePath("/projects");
  revalidatePath("/clients");
  revalidatePath("/");
}

function toNumber(value: string) {
  const cleaned = value.replace(/[\s,R]/gi, "");
  return cleaned === "" ? NaN : Number(cleaned);
}

export async function saveInvoice(input: InvoiceInput): Promise<InvoiceResult> {
  await requireMember();
  const fieldErrors: InvoiceResult["fieldErrors"] = {};
  const lineErrors: Record<number, string> = {};

  if (!input.client_id) fieldErrors.client_id = "Choose a client.";
  if (!DATE.test(input.issue_date)) fieldErrors.issue_date = "Enter the issue date.";
  if (!DATE.test(input.due_date)) fieldErrors.due_date = "Enter the due date.";
  else if (DATE.test(input.issue_date) && input.due_date < input.issue_date)
    fieldErrors.due_date = "The due date can't be before the issue date.";

  const deductionValue = input.deduction_value.trim() ? toNumber(input.deduction_value) : null;
  const deductionLabel = input.deduction_label.trim().slice(0, 80);
  const deductionKind = input.deduction_kind === "amount" ? "amount" : "percent";
  if (deductionValue !== null) {
    if (!Number.isFinite(deductionValue) || deductionValue < 0)
      fieldErrors.deduction_value =
        deductionKind === "percent" ? "Enter a percentage, like 30." : "Enter an amount in Rands.";
    else if (deductionKind === "percent" && deductionValue > 100)
      fieldErrors.deduction_value = "A percentage can't be more than 100.";
    if (!deductionLabel) fieldErrors.deduction_label = "Say what the deduction is for.";
  }

  const lines = input.lines
    .map((l, index) => ({
      index,
      description: l.description.trim(),
      detail: l.detail.trim(),
      quantity: toNumber(l.quantity),
      unit_price: toNumber(l.unit_price),
      blank:
        !l.description.trim() && !l.detail.trim() && !l.quantity.trim() && !l.unit_price.trim(),
    }))
    .filter((l) => !l.blank);

  if (lines.length === 0) fieldErrors.lines = "Add at least one line.";
  for (const l of lines) {
    if (!l.description) lineErrors[l.index] = "Describe this line.";
    else if (!Number.isFinite(l.quantity) || l.quantity <= 0)
      lineErrors[l.index] = "Quantity must be more than 0.";
    else if (!Number.isFinite(l.unit_price) || l.unit_price < 0)
      lineErrors[l.index] = "Enter a price in Rands, like 2500.";
  }

  if (Object.keys(fieldErrors).length > 0 || Object.keys(lineErrors).length > 0) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors, lineErrors };
  }

  const header = {
    client_id: input.client_id,
    project_id: input.project_id || null,
    issue_date: input.issue_date,
    due_date: input.due_date,
    notes: input.notes.trim() || null,
    client_reference: input.client_reference.trim().slice(0, 100) || null,
    deduction_label: deductionValue === null ? null : deductionLabel,
    deduction_kind: deductionValue === null ? null : deductionKind,
    deduction_value: deductionValue === null ? null : Math.round(deductionValue * 100) / 100,
  };

  let id = input.id;
  if (id) {
    const { error } = await (await db()).from("invoices").update(header).eq("id", id);
    if (error) return failed("update", error);
    const { error: clearError } = await (
      await db()
    )
      .from("invoice_lines")
      .delete()
      .eq("invoice_id", id);
    if (clearError) return failed("update the lines of", clearError);
  } else {
    const { data, error } = await (
      await db()
    )
      .from("invoices")
      .insert(header)
      .select("id")
      .single();
    if (error || !data) return failed("create", error);
    id = data.id as string;
  }

  const { error: lineError } = await (await db()).from("invoice_lines").insert(
    lines.map((l, i) => ({
      invoice_id: id,
      position: i + 1,
      description: l.description,
      detail: l.detail || null,
      quantity: l.quantity,
      unit_price: l.unit_price,
    })),
  );
  if (lineError) return failed("save the lines of", lineError);

  refresh();
  return { ok: true, message: input.id ? "Invoice updated." : "Invoice created.", id };
}

function failed(what: string, error: { message: string; code?: string } | null): InvoiceResult {
  console.error(`Could not ${what} invoice:`, error?.message);
  if (error?.code === "23503") {
    return {
      ok: false,
      message: "That client or project no longer exists. Choose another one.",
    };
  }
  return { ok: false, message: `Could not ${what} the invoice. Please try again.` };
}

export async function setInvoicePaid(
  id: string,
  paid: boolean,
  paidDate?: string,
): Promise<{ ok: boolean; message: string }> {
  await requireMember();
  if (!id) return { ok: false, message: "No invoice was chosen." };
  const date = paidDate && DATE.test(paidDate) ? paidDate : todayISO();
  const { error } = await (
    await db()
  )
    .from("invoices")
    .update(paid ? { status: "paid", paid_date: date } : { status: "pending", paid_date: null })
    .eq("id", id);
  if (error) {
    console.error("Could not change invoice status:", error.message);
    return { ok: false, message: "The invoice could not be updated. Please try again." };
  }
  refresh();
  return { ok: true, message: paid ? "Marked as paid." : "Marked as unpaid." };
}

export async function deleteInvoice(id: string): Promise<{ ok: boolean; message: string }> {
  await requireMember();
  if (!id) return { ok: false, message: "No invoice was chosen." };
  const { error } = await (await db()).from("invoices").delete().eq("id", id);
  if (error) {
    console.error("Could not delete invoice:", error.message);
    return { ok: false, message: "The invoice could not be deleted. Please try again." };
  }
  refresh();
  return { ok: true, message: "Invoice deleted." };
}
