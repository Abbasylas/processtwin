import type { Run } from "./model";

export const shortDate = (date: string, timeZone = "UTC") =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  }).format(new Date(date));
export const money = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
/** For estimates, where cents would suggest too much precision. */
export const roundMoney = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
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
