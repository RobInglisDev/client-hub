const randFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** South African Rand, shown as R 8,500.00. */
export function formatRand(value: number | string | null | undefined) {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return `R ${randFormatter.format(Number.isFinite(n) ? n : 0)}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** A database date (YYYY-MM-DD) shown as 15 Jan 2027. */
export function formatDate(value: string | null | undefined) {
  if (!value) return "No date";
  return dateFormatter.format(new Date(`${value}T00:00:00Z`));
}
