"use server";

import { revalidatePath } from "next/cache";
import type { AppStatus, AppType } from "@/lib/model";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/supabase";

/*
  Application add, edit and delete.
  There is no sign-in yet: the database rules that allow these writes are marked temporary.
  The login step adds a caller check here.
*/

export type ApplicationField =
  "name" | "client_id" | "app_type" | "status" | "live_url" | "code_url" | "go_live_date" | "notes";

export type ApplicationFormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<ApplicationField, string>>;
};

const TYPES: AppType[] = ["web", "phone", "other"];
const STATUSES: AppStatus[] = ["in_development", "live", "retired"];

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Accepts "example.com" as well as a full address, and stores it with https://. */
function link(value: string) {
  if (!value) return null;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function validLink(value: string | null) {
  if (!value) return true;
  try {
    const u = new URL(value);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
  } catch {
    return false;
  }
}

function refresh() {
  revalidatePath("/applications");
  revalidatePath("/projects");
  revalidatePath("/clients");
  revalidatePath("/");
}

export async function saveApplication(
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  await requireMember();
  const id = text(formData, "id");
  const values = {
    name: text(formData, "name"),
    client_id: text(formData, "client_id"),
    app_type: text(formData, "app_type") as AppType,
    status: text(formData, "status") as AppStatus,
    live_url: link(text(formData, "live_url")),
    code_url: link(text(formData, "code_url")),
    go_live_date: text(formData, "go_live_date") || null,
    notes: text(formData, "notes") || null,
  };

  const fieldErrors: ApplicationFormState["fieldErrors"] = {};
  if (!values.name) fieldErrors.name = "Enter a name for the application.";
  else if (values.name.length > 200) fieldErrors.name = "Keep it under 200 characters.";
  if (!values.client_id) fieldErrors.client_id = "Choose a client.";
  if (!TYPES.includes(values.app_type)) fieldErrors.app_type = "Choose a type.";
  if (!STATUSES.includes(values.status)) fieldErrors.status = "Choose a status.";
  if (!validLink(values.live_url)) fieldErrors.live_url = "Enter a web address, like myapp.co.za.";
  if (!validLink(values.code_url))
    fieldErrors.code_url = "Enter a web address, like github.com/you/app.";
  if (values.go_live_date && !/^\d{4}-\d{2}-\d{2}$/.test(values.go_live_date))
    fieldErrors.go_live_date = "Enter a valid date.";
  if (values.notes && values.notes.length > 4000)
    fieldErrors.notes = "Keep notes under 4,000 characters.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  const table = (await db()).from("applications");
  const { error } = id ? await table.update(values).eq("id", id) : await table.insert(values);
  if (error) {
    console.error("Could not save application:", error.message);
    if (error.code === "23503") {
      return {
        ok: false,
        message: "That client no longer exists. Choose another one.",
        fieldErrors: { client_id: "Choose a client." },
      };
    }
    if (error.code === "23514") {
      return {
        ok: false,
        message:
          "Projects for another client are linked to this application. Unlink them before changing the client.",
        fieldErrors: { client_id: "Projects of the old client are linked." },
      };
    }
    return { ok: false, message: "The application could not be saved. Please try again." };
  }

  refresh();
  return { ok: true, message: id ? "Application updated." : "Application added." };
}

export async function deleteApplication(id: string): Promise<{ ok: boolean; message: string }> {
  await requireMember();
  if (!id) return { ok: false, message: "No application was chosen." };
  const { error } = await (await db()).from("applications").delete().eq("id", id);
  if (error) {
    console.error("Could not delete application:", error.message);
    return { ok: false, message: "The application could not be deleted. Please try again." };
  }
  refresh();
  return { ok: true, message: "Application deleted. Its projects are kept." };
}
