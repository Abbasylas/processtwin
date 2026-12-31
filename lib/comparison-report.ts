import { defaultSettings } from "./settings";
import {
  uid,
  type Project,
  type Run,
  type Scenario,
  type Report,
  type Resource,
  type ScenarioOutcome,
} from "./model";
import { finance } from "./economics";
import { applyScenario } from "./scenario-model";

export type ScenarioResult = { scenario: Scenario; result: Run };

function outcome(
  project: Project,
  run: Run,
  scenario?: Scenario,
): ScenarioOutcome {
  return {
    runId: run.id,
    scenarioId: scenario?.id,
    name: scenario?.name ?? "Current plan",
    config: { ...run.config },
    resources: structuredClone(project.resources),
    completed: run.completed,
    averageWait: run.averageWait,
    utilization: run.utilization,
    cost: run.cost,
    waiting: run.frames.at(-1)?.waiting ?? 0,
    bottleneck: run.bottleneck,
    breakdown: run.breakdown,
  };
}

export function createComparisonReport(
  project: Project,
  baseline: Run,
  results: ScenarioResult[],
): Report {
  if (!results.length)
    throw new Error(
      "Choose at least one scenario to generate a comparison report.",
    );
  if (
    [baseline, ...results.map((item) => item.result)].some(
      (run) =>
        run.projectId !== project.id ||
        run.config.seed !== baseline.config.seed ||
        run.config.minutes !== baseline.config.minutes,
    )
  ) {
    throw new Error(
      "Comparison results must use the same project, seed, and time horizon.",
    );
  }
  return {
    id: uid(),
    name: project.name + ": options compared",
    runId: baseline.id,
    created: new Date().toISOString(),
    comparison: {
      projectId: project.id,
      projectName: project.name,
      baseline: outcome(project, baseline),
      scenarios: results.map(({ scenario, result }) =>
        outcome(applyScenario(project, scenario), result, scenario),
      ),
    },
  };
}

export function outcomeDifferences(
  baseline: ScenarioOutcome,
  alternative: ScenarioOutcome,
) {
  const baselineUnitCost = baseline.completed
    ? baseline.cost / baseline.completed
    : null;
  const alternativeUnitCost = alternative.completed
    ? alternative.cost / alternative.completed
    : null;
  return {
    completed: alternative.completed - baseline.completed,
    averageWait: alternative.averageWait - baseline.averageWait,
    utilizationPoints: (alternative.utilization - baseline.utilization) * 100,
    cost: alternative.cost - baseline.cost,
    costPerCompletion:
      baselineUnitCost !== null && alternativeUnitCost !== null
        ? alternativeUnitCost - baselineUnitCost
        : null,
    waiting: alternative.waiting - baseline.waiting,
  };
}

export function comparisonCsv(report: Report) {
  if (!report.comparison)
    throw new Error("This report has no comparison results.");
  const { baseline, scenarios } = report.comparison;
  const settings = baseline.breakdown?.settings ?? defaultSettings;
  const { currency } = settings;
  const spent = (item: ScenarioOutcome, kind: Resource["kind"]) =>
    item.breakdown
      ? item.breakdown.resources
          .filter((resource) => resource.kind === kind)
          .reduce((sum, resource) => sum + resource.cost, 0)
      : "Not recorded";
  const rows: (string | number)[][] = [
    [
      "Scenario",
      "Arrival interval (min)",
      "Seed",
      "Horizon (min)",
      "Resource capacities / stock",
      "Completed",
      "Change in completed",
      "Average wait (min)",
      "Change in wait (min)",
      "Utilization (%)",
      "Change in utilization (percentage points)",
      "Total cost (" + currency + ")",
      "Change in cost (" + currency + ")",
      "Cost per completion (" + currency + ")",
      "Change in cost per completion (" + currency + ")",
      "Waiting at end",
      "Bottleneck",
      "People (" + currency + ")",
      "Equipment (" + currency + ")",
      "Stock (" + currency + ")",
      "Other costs (" + currency + ")",
      "Left after costs (" + currency + ")",
    ],
    ...[baseline, ...scenarios].map((item) => {
      const difference = outcomeDifferences(baseline, item);
      return [
        item.name,
        item.config.interval,
        item.config.seed,
        item.config.minutes,
        item.resources
          .map((resource) => resource.name + "=" + resource.capacity)
          .join(" | "),
        item.completed,
        difference.completed,
        item.averageWait,
        difference.averageWait,
        item.utilization * 100,
        difference.utilizationPoints,
        item.cost,
        difference.cost,
        item.completed ? item.cost / item.completed : "No completions",
        difference.costPerCompletion ?? "Not available",
        item.waiting,
        item.bottleneck,
        spent(item, "People"),
        spent(item, "Equipment"),
        spent(item, "Inventory"),
        item.breakdown?.fixed ?? "Not recorded",
        finance(item, settings).result ?? "Value of an item not set",
      ];
    }),
  ];
  return rows
    .map((row) =>
      row
        .map((cell) =>
          typeof cell === "number"
            ? String(cell)
            : '"' +
              (/^[=+\-@]/.test(cell) ? "'" : "") +
              cell.replaceAll('"', '""') +
              '"',
        )
        .join(","),
    )
    .join("\n");
}

export function downloadComparison(report: Report) {
  const url = URL.createObjectURL(
    new Blob([comparisonCsv(report)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = report.name.replace(/[^a-z0-9]+/gi, "-") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
