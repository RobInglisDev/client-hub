"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/supabase";

/*
  Client add, edit and delete.
  There is no sign-in yet: the whole site sits behind Vercel's own sign-in, and the database rules
  that allow these writes are marked temporary. The login step adds a caller check here.
*/

export type ClientField =
  "company_name" | "contact_name" | "email" | "phone" | "status" | "billing_address" | "notes";

export type ClientFormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<ClientField, string>>;
  /** Changes on every successful save so the form can react to it. */
  savedAt?: number;
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveClient(
  _prev: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  await requireMember();
  const id = text(formData, "id");
  const values = {
    company_name: text(formData, "company_name"),
    contact_name: text(formData, "contact_name"),
    email: text(formData, "email").toLowerCase(),
    phone: text(formData, "phone") || null,
    status: text(formData, "status") || "lead",
    notes: text(formData, "notes") || null,
    billing_address: text(formData, "billing_address") || null,
  };

  const fieldErrors: ClientFormState["fieldErrors"] = {};
  if (!values.company_name) fieldErrors.company_name = "Enter the company name.";
  if (!values.contact_name) fieldErrors.contact_name = "Enter a contact person.";
  if (!values.email) fieldErrors.email = "Enter an email address.";
  else if (!EMAIL.test(values.email)) fieldErrors.email = "That email address doesn't look right.";
  if (values.company_name.length > 200) fieldErrors.company_name = "Keep it under 200 characters.";
  if (values.billing_address && values.billing_address.length > 500)
    fieldErrors.billing_address = "Keep the address under 500 characters.";
  if (values.notes && values.notes.length > 4000)
    fieldErrors.notes = "Keep notes under 4,000 characters.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  const table = (await db()).from("clients");
  const { error } = id ? await table.update(values).eq("id", id) : await table.insert(values);

  if (error) {
    console.error("Could not save client:", error.message);
    if (error.code === "23503") {
      return {
        ok: false,
        message: "That status no longer exists. Pick another one.",
        fieldErrors: { status: "Pick a status." },
      };
    }
    return { ok: false, message: "The client could not be saved. Please try again." };
  }

  revalidatePath("/clients");
  revalidatePath("/");
  return { ok: true, message: id ? "Client updated." : "Client added.", savedAt: Date.now() };
}

export async function deleteClient(id: string): Promise<{ ok: boolean; message: string }> {
  await requireMember();
  if (!id) return { ok: false, message: "No client was chosen." };

  const { error } = await (await db()).from("clients").delete().eq("id", id);
  if (error) {
    console.error("Could not delete client:", error.message);
    if (error.code === "23503") {
      return {
        ok: false,
        message:
          "This client still has projects or invoices, so it can't be deleted. Set it to Inactive instead.",
      };
    }
    return { ok: false, message: "The client could not be deleted. Please try again." };
  }

  revalidatePath("/clients");
  revalidatePath("/");
  return { ok: true, message: "Client deleted." };
}
