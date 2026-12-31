import type { Project, Resource, RunConfig, Settings } from "./model";

export const defaultSettings: Settings = {
  currency: "USD",
  itemName: "items",
  minutes: 480,
  interval: 3,
  workdays: 21,
  fixedCost: 0,
  payrollExtra: 0,
  goal: "keep-up",
};
/** Older projects have no settings of their own yet. */
export const settingsOf = (project: Pick<Project, "settings">): Settings => ({
  ...defaultSettings,
  ...project.settings,
});

/** A normal shift for this project; the fixed seed keeps plans comparable. */
export const shiftOf = (project: Pick<Project, "settings">): RunConfig => {
  const { minutes, interval } = settingsOf(project);
  return { minutes, interval, seed: 42 };
};

/** People are normally paid for the whole shift, machines while running. */
export const paidFor = (resource: Pick<Resource, "kind" | "paid">) =>
  resource.paid ?? (resource.kind === "People" ? "shift" : "busy");

export const goals = {
  "keep-up": "Keep up at the lowest cost",
  profit: "Leave the most money after costs",
  "cost-each": "Lowest cost for each finished item",
  wait: "Shortest wait",
} as const satisfies Record<Settings["goal"], string>;

export const currencies = [
  "USD", "EUR", "GBP", "AED", "AUD", "BHD", "BRL", "CAD", "CHF", "CNY", "DKK",
  "EGP", "HKD", "INR", "IQD", "JOD", "JPY", "KRW", "KWD", "LBP", "MAD", "MXN",
  "MYR", "NGN", "NOK", "NZD", "OMR", "PHP", "PKR", "PLN", "QAR", "SAR", "SEK",
  "SGD", "THB", "TND", "TRY", "ZAR",
] as const;
