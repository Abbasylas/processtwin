import { z } from "zod";
import { industries, type Graph } from "./model";

const id = z.string().min(1).max(100);
const name = z.string().trim().min(2, "Use at least two characters.").max(120);

const graphOf = <const K extends readonly [string, ...string[]]>(kinds: K) =>
  z.object({
    steps: z
      .array(
        z.object({
          id,
          kind: z.enum(kinds),
          label: z.string().max(160),
          x: z.number(),
          y: z.number(),
          duration: z.number().min(0).max(10080),
          resourceId: id.optional(),
          inventoryId: id.optional(),
          units: z.number().int().min(1).optional(),
          threshold: z.number().min(0).optional(),
        }),
      )
      .max(200),
    connections: z
      .array(
        z.object({
          id: z.string().min(1).max(250),
          source: id,
          target: id,
          branch: z.enum(["yes", "no"]).optional(),
          weight: z.number().min(0).optional(),
        }),
      )
      .max(500),
  });

export const processGraph = graphOf([
  "arrival",
  "queue",
  "activity",
  "decision",
  "exit",
]);
export const automationGraph = graphOf([
  "trigger",
  "condition",
  "simulation",
  "scenario",
  "report",
  "notification",
  "optimize",
]);

export const newProject = z.object({
  name,
  industry: z.enum(industries),
  description: z.string().trim().max(500),
});
export const projectChanges = z.object({
  id,
  version: z.number().int(),
  name,
  description: z.string().max(500),
  graph: processGraph,
  resources: z
    .array(
      z.object({
        id,
        name: z.string().max(120),
        kind: z.enum(["People", "Equipment", "Inventory"]),
        capacity: z.number().int().min(0).max(1_000_000),
        hourlyCost: z.number().min(0),
        unitCost: z.number().min(0).optional(),
      }),
    )
    .max(50),
});
export const runRequest = z.object({
  projectId: id,
  minutes: z.number().int().min(1).max(10080),
  interval: z.number().min(0.25).max(10080),
  seed: z.number().int(),
});
export const newScenario = z.object({ projectId: id, name });
export const scenarioChanges = z.object({
  id,
  name,
  interval: z.number().min(0.25).max(10080),
  capacity: z.number().int().min(0).max(1_000_000),
  resourceId: id.optional(),
});
export const automationChanges = z.object({
  id,
  version: z.number().int(),
  name,
  trigger: z.enum(["Manual", "Simulation completed"]),
  graph: automationGraph,
});
export const automationSwitch = z.object({ id, enabled: z.boolean() });
export const reference = id;

// Editors work with the general graph type; the schemas above check its kinds.
type WithGraph<T> = Omit<T, "graph"> & { graph: Graph };
export type ProjectChanges = WithGraph<z.infer<typeof projectChanges>>;
export type ScenarioChanges = z.infer<typeof scenarioChanges>;
export type AutomationChanges = WithGraph<z.infer<typeof automationChanges>>;
