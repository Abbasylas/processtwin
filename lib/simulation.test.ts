import { describe, it, expect } from "vitest";
import { simulate } from "./simulation";
import { projectTemplate, defaultConfig, type Project } from "./model";
const project: Project = {
  id: "test",
  name: "Test",
  description: "",
  industry: "Warehousing",
  status: "Active",
  updated: "",
  color: "lavender",
  ...projectTemplate("Warehousing"),
};
describe("simulation", () => {
  it("reproduces a seeded run and accounts for completed entities", () => {
    const a = simulate(project, defaultConfig);
    expect(a).toEqual(simulate(project, defaultConfig));
    expect(a.completed).toBeGreaterThan(0);
    expect(a.utilization).toBeGreaterThan(0);
    expect(a.utilization).toBeLessThanOrEqual(1);
    expect(a.frames.at(-1)?.minute).toBe(480);
  });
  it("reduces contention when adding capacity", () => {
    const a = simulate(project, defaultConfig);
    const b = simulate(
      {
        ...project,
        resources: project.resources.map((r) => ({ ...r, capacity: 10 })),
      },
      defaultConfig,
    );
    expect(b.averageWait).toBeLessThan(a.averageWait);
    expect(b.completed).toBeGreaterThan(a.completed);
  });
  it("rejects disconnected process routes", () =>
    expect(() =>
      simulate(
        { ...project, graph: { ...project.graph, connections: [] } },
        defaultConfig,
      ),
    ).toThrow("route to an exit"));
});
