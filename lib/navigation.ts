export const views = [
  "overview",
  "projects",
  "simulations",
  "scenarios",
  "automations",
  "reports",
  "analytics",
  "team",
  "settings",
  "docs",
] as const;
export type View = (typeof views)[number];
export const viewNames: Record<View, string> = {
  overview: "Overview",
  projects: "Projects",
  simulations: "Simulations",
  scenarios: "Scenarios",
  automations: "Automations",
  reports: "Reports",
  analytics: "Analytics",
  team: "Team",
  settings: "Settings",
  docs: "Documentation",
};
export const viewHref = (view: View) =>
  view === "overview" ? "/" : "/" + view;
