import type * as React from "react";

/** A labelled form field with an optional error or hint under it. Give the input id `f-<name>`. */
export function Field({
  label,
  name,
  required,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  name: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className ?? "flex flex-col gap-1.5"}>
      <label htmlFor={`f-${name}`} className="text-sm font-semibold">
        {label}
        {required && (
          <span className="text-danger-fg" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`f-${name}-error`} className="text-sm font-medium text-danger-fg">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** aria props that tie an input to its error message. */
export function errorProps(name: string, error?: string) {
  return error ? { "aria-invalid": true as const, "aria-describedby": `f-${name}-error` } : {};
}
