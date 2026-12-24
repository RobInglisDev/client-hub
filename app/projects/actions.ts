"use server";

import { revalidatePath } from "next/cache";
import type { ProjectStage, ProjectStatus } from "@/lib/model";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/supabase";

export type ProjectField =
  "name" | "client_id" | "status" | "stage" | "application_id" | "due_date" | "budget" | "notes";

export type ProjectFormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<ProjectField, string>>;
};

const STATUSES: ProjectStatus[] = ["not_started", "in_progress", "on_hold", "completed"];
const STAGES: ProjectStage[] = ["design", "build", "test", "deploy", "hypercare", "done"];

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function refresh() {
  revalidatePath("/projects");
  revalidatePath("/applications");
  revalidatePath("/clients");
  revalidatePath("/invoices");
  revalidatePath("/");
}

export async function saveProject(
  _prev: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  await requireMember();
  const id = text(formData, "id");
  const budgetText = text(formData, "budget").replace(/[\s,R]/gi, "");
  const values = {
    name: text(formData, "name"),
    client_id: text(formData, "client_id"),
    status: text(formData, "status") as ProjectStatus,
    stage: (text(formData, "stage") || "design") as ProjectStage,
    application_id: text(formData, "application_id") || null,
    due_date: text(formData, "due_date") || null,
    budget: budgetText === "" ? null : Number(budgetText),
    notes: text(formData, "notes") || null,
  };

  const fieldErrors: ProjectFormState["fieldErrors"] = {};
  if (!values.name) fieldErrors.name = "Enter a project name.";
  else if (values.name.length > 200) fieldErrors.name = "Keep it under 200 characters.";
  if (!values.client_id) fieldErrors.client_id = "Choose a client.";
  if (!STATUSES.includes(values.status)) fieldErrors.status = "Choose a status.";
  if (!STAGES.includes(values.stage)) fieldErrors.stage = "Choose a stage.";
  if (values.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(values.due_date))
    fieldErrors.due_date = "Enter a valid date.";
  if (values.budget !== null && (!Number.isFinite(values.budget) || values.budget < 0))
    fieldErrors.budget = "Enter an amount in Rands, like 8500.";
  if (values.notes && values.notes.length > 4000)
    fieldErrors.notes = "Keep notes under 4,000 characters.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  const table = (await db()).from("projects");
  const { error } = id ? await table.update(values).eq("id", id) : await table.insert(values);
  if (error) {
    console.error("Could not save project:", error.message);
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
        message: "That application belongs to a different client.",
        fieldErrors: { application_id: "Choose one of this client's applications, or none." },
      };
    }
    return { ok: false, message: "The project could not be saved. Please try again." };
  }

  refresh();
  return { ok: true, message: id ? "Project updated." : "Project added." };
}

export async function setProjectStatus(
  id: string,
  status: ProjectStatus,
): Promise<{ ok: boolean; message: string }> {
  await requireMember();
  if (!id || !STATUSES.includes(status)) return { ok: false, message: "That move isn't allowed." };
  const { error } = await (await db()).from("projects").update({ status }).eq("id", id);
  if (error) {
    console.error("Could not move project:", error.message);
    return { ok: false, message: "The project could not be moved. Please try again." };
  }
  refresh();
  return { ok: true, message: "Project moved." };
}

export async function deleteProject(id: string): Promise<{ ok: boolean; message: string }> {
  await requireMember();
  if (!id) return { ok: false, message: "No project was chosen." };
  const { error } = await (await db()).from("projects").delete().eq("id", id);
  if (error) {
    console.error("Could not delete project:", error.message);
    if (error.code === "23503") {
      return {
        ok: false,
        message: "This project has invoices, so it can't be deleted. Mark it Completed instead.",
      };
    }
    return { ok: false, message: "The project could not be deleted. Please try again." };
  }
  refresh();
  return { ok: true, message: "Project deleted." };
}
