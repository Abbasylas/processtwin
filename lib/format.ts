import type { Run } from "./model";

// A fixed zone keeps server and browser output identical.
export const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

export function downloadRun(run: Run) {
  const rows = [
    "minute,completed,waiting,active,cost_usd",
    ...run.frames.map((frame) =>
      [
        frame.minute,
        frame.completed,
        frame.waiting,
        frame.active,
        frame.cost.toFixed(2),
      ].join(","),
    ),
  ];
  const url = URL.createObjectURL(
    new Blob([rows.join("\n")], { type: "text/csv" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = run.name.replace(/[^a-z0-9]+/gi, "-") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
