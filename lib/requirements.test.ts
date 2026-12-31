import { describe, it, expect } from "vitest";
import { simulate } from "./simulation";
import { executeAutomation } from "./automation";
import { defaultConfig, projectTemplate, type Project } from "./model";

const project: Project = {
  id: "test",
  name: "Test",
  industry: "Warehousing",
  description: "",
  status: "Active",
  color: "mint",
  updated: "",
  ...projectTemplate("Warehousing"),
};
describe("process model requirements", () => {
  it("consumes finite stock and charges unit cost", () => {
    const model = structuredClone(project);
    model.resources.push({
      id: "stock",
      name: "Boxes",
      kind: "Inventory",
      capacity: 3,
      hourlyCost: 0,
      unitCost: 5,
    });
    model.graph.steps = model.graph.steps.map((step) =>
      step.id === "step-2" ? { ...step, inventoryId: "stock", units: 1 } : step,
    );
    const run = simulate(model, defaultConfig);
    expect(run.completed).toBe(3);
    expect(run.frames.at(-1)?.inventory?.stock).toBe(0);
    expect(run.frames.at(-1)?.waiting).toBeGreaterThan(0);
    expect(run.frames[0].cost).toBe(0);
    expect(run.cost).toBeGreaterThanOrEqual(15);
  });
  it("honors disabled routes and preserves node playback", () => {
    const model = structuredClone(project);
    model.graph.steps.push({
      id: "fast",
      kind: "exit",
      label: "Fast exit",
      x: 0,
      y: 0,
      duration: 0,
    });
    model.graph.connections.push({
      id: "disabled",
      source: "step-0",
      target: "fast",
      weight: 0,
    });
    const run = simulate(model, defaultConfig);
    expect(run.frames.at(-1)?.nodes?.fast.completed).toBe(0);
    expect(run.graph).toEqual(model.graph);
  });
  it("rejects invalid resources and missing assignments", () => {
    const model = structuredClone(project);
    model.resources[0].capacity = -1;
    expect(() => simulate(model, defaultConfig)).toThrow("capacity");
    model.resources = [];
    expect(() => simulate(model, defaultConfig)).toThrow("Assign");
  });
});
describe("automation graph validation", () => {
  it("reports a dangling route as a failed execution", async () => {
    const result = await executeAutomation(
      {
        id: "test",
        name: "Test",
        projectId: "test",
        enabled: true,
        trigger: "Manual",
        graph: {
          steps: [
            {
              id: "start",
              kind: "trigger",
              label: "Start",
              x: 0,
              y: 0,
              duration: 0,
            },
          ],
          connections: [{ id: "broken", source: "start", target: "missing" }],
        },
      },
      {
        simulate: async () => {
          throw Error("Unexpected simulation");
        },
        optimize: async () => {
          throw Error("Unexpected optimization");
        },
        scenario: () => "",
        report: () => "",
        notify: () => {},
      },
    );
    expect(result.status).toBe("Failed");
  });
});
