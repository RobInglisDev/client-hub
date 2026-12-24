"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/field";
import { buttonClass, inputClass } from "@/components/ui";
import { createLogin, signIn, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [signInState, signInAction, signingIn] = useActionState<LoginState, FormData>(signIn, null);
  const [createState, createAction, creating] = useActionState<LoginState, FormData>(
    createLogin,
    null,
  );
  const state = mode === "signin" ? signInState : createState;
  const pending = signingIn || creating;

  return (
    <form action={mode === "signin" ? signInAction : createAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {state && (
        <p
          role={state.tone === "error" ? "alert" : "status"}
          className={
            state.tone === "error"
              ? "rounded-lg bg-danger-bg px-3 py-2 text-sm font-medium text-danger-fg"
              : "rounded-lg bg-success-bg px-3 py-2 text-sm text-success-fg"
          }
        >
          {state.message}
        </p>
      )}
      <Field label="Email" name="email" required>
        <input
          id="f-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className={inputClass}
        />
      </Field>
      <Field
        label={mode === "signin" ? "Password" : "Choose a password"}
        name="password"
        required
        hint={mode === "create" ? "At least 10 characters." : undefined}
      >
        <input
          id="f-password"
          name="password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={mode === "create" ? 10 : undefined}
          className={inputClass}
        />
      </Field>
      <button type="submit" className={buttonClass()} disabled={pending}>
        {pending ? "Please wait…" : mode === "signin" ? "Sign in" : "Create login"}
      </button>
      <button
        type="button"
        className={buttonClass("ghost")}
        onClick={() => setMode(mode === "signin" ? "create" : "signin")}
      >
        {mode === "signin" ? "First time here? Create your login" : "I already have a login"}
      </button>
    </form>
  );
}
