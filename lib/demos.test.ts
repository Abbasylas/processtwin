import { describe, it, expect } from "vitest";
import { createDecisionDemos } from "./demos";
import { replaceOldDemos } from "./demo-migration";
import { applyScenario } from "./scenario-model";
import { simulate } from "./simulation";
import { defaultConfig, projectTemplate, type Project } from "./model";

const demos = createDecisionDemos();
const run = (id: string) => demos.runs.find((item) => item.id === id + "-run")!;
describe("decision demos", () => {
  it("demonstrates staffing gains with the actual simulation engine", () => {
    expect(run("demo-v2-support-extra").completed).toBeGreaterThan(
      run("demo-v2-support-baseline").completed,
    );
    expect(run("demo-v2-support-extra").averageWait).toBeLessThan(
      run("demo-v2-support-baseline").averageWait,
    );
  });
  it("demonstrates an inventory stockout independently of staffing", () => {
    expect(run("demo-v2-packing-baseline").completed).toBe(40);
    expect(run("demo-v2-packing-stock").completed).toBeGreaterThan(100);
    expect(
      run("demo-v2-packing-baseline").frames.at(-1)?.inventory?.boxes,
    ).toBe(0);
  });
  it("distinguishes the wrong resource change from the true bottleneck", () => {
    const baseline = run("demo-v2-clinic-baseline");
    expect(run("demo-v2-clinic-reception").completed).toBe(baseline.completed);
    expect(run("demo-v2-clinic-review").completed).toBeGreaterThan(
      baseline.completed,
    );
  });
  it("reproduces every prepared scenario using shared scenario application", () => {
    for (const scenario of demos.scenarios) {
      const project = demos.projects.find(
        (project) => project.id === scenario.projectId,
      )!;
      const result = simulate(applyScenario(project, scenario), defaultConfig);
      expect(result.completed).toBe(run(scenario.id).completed);
      expect(result.cost).toBe(run(scenario.id).cost);
    }
  });
  it("removes the old demos and dependent records while retaining custom projects", () => {
    const custom: Project = {
      id: "custom",
      name: "My operation",
      industry: "Retail",
      description: "",
      status: "Draft",
      color: "mint",
      updated: "",
      ...projectTemplate("Retail"),
    };
    const old = { ...custom, id: "warehouse", name: "Warehouse Fulfillment" };
    const migrated = replaceOldDemos(
      {
        projects: [old, custom],
        runs: [{ ...demos.runs[0], id: "legacy-run", projectId: "warehouse" }],
        reports: [
          {
            id: "legacy-report",
            runId: "legacy-run",
            name: "Old",
            created: "",
          },
        ],
        automations: [
          { ...demos.automations[0], id: "wait-alert", projectId: "warehouse" },
        ],
        executions: [
          {
            id: "old-execution",
            automationId: "wait-alert",
            name: "Old",
            created: "",
            status: "Completed",
            logs: [],
          },
        ],
      },
      demos,
    );
    expect(migrated.projects?.map((project) => project.id)).toEqual([
      ...demos.projects.map((project) => project.id),
      "custom",
    ]);
    expect(migrated.runs?.some((item) => item.id === "legacy-run")).toBe(false);
    expect(migrated.reports?.some((item) => item.id === "legacy-report")).toBe(
      false,
    );
    expect(migrated.executions).toEqual([]);
  });
});
