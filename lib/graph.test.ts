import { describe, expect, it } from "vitest";
import { connectNodes } from "./graph";
import { automationTemplate, projectTemplate } from "./model";

describe("editor connections", () => {
  it("connects arrival to an activity and an activity to exit", () => {
    const graph = projectTemplate("Warehousing").graph;
    graph.connections = [];
    const first = connectNodes(graph, "step-0", "step-2");
    const complete = connectNodes(first, "step-2", "step-4");
    expect(
      complete.connections.map((edge) => [edge.source, edge.target]),
    ).toEqual([
      ["step-0", "step-2"],
      ["step-2", "step-4"],
    ]);
  });
  it("preserves existing routes and settings when adding a route", () => {
    const graph = projectTemplate("Warehousing").graph;
    graph.connections[0].weight = 3;
    const connected = connectNodes(graph, "step-0", "step-4");
    expect(connected.connections).toHaveLength(5);
    expect(connected.connections[0].weight).toBe(3);
    expect(graph.connections).toHaveLength(4);
  });
  it("rejects duplicates, self loops and invalid endpoints", () => {
    const graph = projectTemplate("Warehousing").graph;
    expect(() => connectNodes(graph, "step-0", "step-1")).toThrow(
      "already connected",
    );
    expect(() => connectNodes(graph, "step-2", "step-2")).toThrow("different");
    expect(() => connectNodes(graph, "step-4", "step-2")).toThrow("exit");
    expect(() => connectNodes(graph, "step-2", "step-0")).toThrow("start");
  });
  it("gives the first and second condition routes Yes and No labels", () => {
    const graph = automationTemplate("Manual");
    graph.connections = graph.connections.filter(
      (edge) => edge.source !== "condition",
    );
    const yes = connectNodes(graph, "condition", "notification");
    const both = connectNodes(yes, "condition", "report");
    expect(both.connections.at(-2)?.branch).toBe("yes");
    expect(both.connections.at(-1)?.branch).toBe("no");
  });
});
