import { describe, it, expect } from "vitest";
import {
  createComparisonReport,
  outcomeDifferences,
  comparisonCsv,
} from "./comparison-report";
import { createDecisionDemos } from "./demos";
import { applyScenario } from "./scenario-model";
import { simulate } from "./simulation";
import { defaultConfig } from "./model";

const demos = createDecisionDemos();
const project = demos.projects.find((item) => item.id === "demo-v2-packing")!;
const baseline = {
  ...simulate(project, defaultConfig),
  id: "baseline",
  name: "Baseline",
  created: "",
};
const scenario = demos.scenarios.find(
  (item) => item.id === "demo-v2-packing-stock",
)!;
const alternative = {
  ...simulate(applyScenario(project, scenario), defaultConfig),
  id: "alternative",
  name: scenario.name,
  created: "",
};
describe("automatic scenario comparison reports", () => {
  it("creates a useful report for a single custom scenario", () => {
    const custom = {
      ...scenario,
      id: "custom-scenario",
      name: "My stock test",
    };
    const report = createComparisonReport(project, baseline, [
      { scenario: custom, result: alternative },
    ]);
    expect(report.comparison?.scenarios[0].name).toBe("My stock test");
    const difference = outcomeDifferences(
      report.comparison!.baseline,
      report.comparison!.scenarios[0],
    );
    expect(difference.completed).toBe(120);
    expect(report.comparison?.baseline.completed).toBe(40);
  });
  it("stores independent snapshots of the settings", () => {
    const model = structuredClone(project);
    const report = createComparisonReport(model, baseline, [
      { scenario, result: alternative },
    ]);
    model.resources[0].capacity = 999;
    expect(report.comparison?.baseline.resources[0].capacity).toBe(40);
    expect(report.comparison?.scenarios[0].resources[0].capacity).toBe(180);
  });
  it("handles zero completions without inventing unit-cost differences", () => {
    const report = createComparisonReport(project, baseline, [
      { scenario, result: alternative },
    ]);
    const base = { ...report.comparison!.baseline, completed: 0 };
    expect(
      outcomeDifferences(base, report.comparison!.scenarios[0])
        .costPerCompletion,
    ).toBeNull();
  });
  it("exports all plan results and differences in CSV", () => {
    const report = createComparisonReport(project, baseline, [
      { scenario, result: alternative },
    ]);
    const csv = comparisonCsv(report);
    expect(csv).toContain("Change in completed");
    expect(csv).toContain("Shipping boxes=180");
    expect(csv.split("\n")).toHaveLength(3);
  });
  it("rejects mismatched seeds and empty comparisons", () => {
    expect(() => createComparisonReport(project, baseline, [])).toThrow(
      "at least one",
    );
    expect(() =>
      createComparisonReport(project, baseline, [
        {
          scenario,
          result: {
            ...alternative,
            config: { ...alternative.config, seed: 1 },
          },
        },
      ]),
    ).toThrow("same project");
  });
});
