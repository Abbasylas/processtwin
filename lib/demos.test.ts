import { describe, it, expect } from "vitest";
import { createDecisionDemos } from "./demos";
import { createExamples } from "./examples";
import { applyScenario } from "./scenario-model";
import { simulate } from "./simulation";
import { defaultConfig } from "./model";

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
  it("gives each workspace its own ids and keeps every link intact", () => {
    const [first, second] = [createExamples(), createExamples()];
    const ids = [first, second].flatMap((set) =>
      [set.projects, set.scenarios, set.runs, set.automations]
        .flat()
        .map((item) => item.id),
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.startsWith("demo-"))).toBe(false);
    const projects = new Set(first.projects.map((item) => item.id));
    const runs = new Set(first.runs.map((item) => item.id));
    const scenarios = new Set(first.scenarios.map((item) => item.id));
    for (const item of [
      ...first.scenarios,
      ...first.runs,
      ...first.automations,
    ])
      expect(projects).toContain(item.projectId);
    for (const item of first.scenarios) expect(runs).toContain(item.runId);
    for (const { demo } of first.projects) {
      expect(scenarios).toContain(demo?.baselineScenarioId);
      expect(scenarios).toContain(demo?.alternativeScenarioId);
    }
  });
});
