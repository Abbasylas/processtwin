import type { State } from "./repository";
import type { createDecisionDemos } from "./demos";

const oldTestNames = new Set([
  "QA process",
  "QA verified process",
  "Inventory verification",
  "Inventory acceptance",
  "Connection reproduction",
  "Connection acceptance",
  "Endpoint verification",
]);
export function replaceOldDemos(
  state: Partial<State>,
  fresh: ReturnType<typeof createDecisionDemos>,
): Partial<State> {
  const projects = Array.isArray(state.projects) ? state.projects : [];
  const oldProjects = new Set([
    "warehouse",
    "restaurant",
    "logistics",
    ...projects
      .filter(
        (project) =>
          ["warehouse", "restaurant", "logistics"].includes(project.id) ||
          oldTestNames.has(project.name) ||
          project.id.startsWith("demo-v2-"),
      )
      .map((project) => project.id),
  ]);
  const runs = Array.isArray(state.runs) ? state.runs : [];
  const oldRuns = new Set(
    runs
      .filter(
        (run) =>
          oldProjects.has(run.projectId) ||
          run.id.startsWith("demo-run-") ||
          run.id.startsWith("demo-v2-"),
      )
      .map((run) => run.id),
  );
  const automations = Array.isArray(state.automations) ? state.automations : [];
  const oldAutomations = new Set([
    "wait-alert",
    "review",
    "report",
    ...automations
      .filter(
        (item) =>
          oldProjects.has(item.projectId) ||
          ["wait-alert", "review", "report"].includes(item.id) ||
          item.id.startsWith("demo-v2-"),
      )
      .map((item) => item.id),
  ]);
  return {
    ...state,
    projects: [
      ...fresh.projects,
      ...projects.filter((project) => !oldProjects.has(project.id)),
    ],
    runs: [...fresh.runs, ...runs.filter((run) => !oldRuns.has(run.id))],
    scenarios: [
      ...fresh.scenarios,
      ...(state.scenarios ?? []).filter(
        (item) =>
          !oldProjects.has(item.projectId) &&
          !["baseline", "expanded"].includes(item.id) &&
          !item.id.startsWith("demo-v2-"),
      ),
    ],
    automations: [
      ...fresh.automations,
      ...automations.filter((item) => !oldAutomations.has(item.id)),
    ],
    reports: [
      ...fresh.reports,
      ...(state.reports ?? []).filter(
        (item) =>
          !oldRuns.has(item.runId) &&
          item.id !== "first-report" &&
          !item.id.startsWith("demo-v2-"),
      ),
    ],
    executions: (state.executions ?? []).filter(
      (item) =>
        !oldAutomations.has(item.automationId) && item.id !== "first-execution",
    ),
    notices: [
      ...fresh.notices,
      ...(state.notices ?? []).filter(
        (item) => item.id !== "welcome" && !item.id.startsWith("demo-v2-"),
      ),
    ],
  };
}
