"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="rounded-card border bg-card p-8 text-center shadow-card">
      <h1 className="text-lg font-bold">Something went wrong loading this page</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        The data could not be loaded. Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
      >
        Try again
      </button>
    </div>
  );
}
