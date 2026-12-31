import type { Automation, Run, Step } from "./model";
export type AutomationActions = {
  simulate: () => Promise<Run>;
  optimize: (baseline?: Run) => Promise<Run>;
  scenario: () => string;
  report: (run?: Run) => string;
  notify: (message: string) => void;
};
export async function executeAutomation(
  workflow: Automation,
  actions: AutomationActions,
  initialRun?: Run,
): Promise<{ status: "Completed" | "Failed"; logs: string[] }> {
  const logs: string[] = [];
  const { steps, connections } = workflow.graph;
  const byId = new Map(steps.map((step) => [step.id, step]));
  const active = new Set<string>();
  let run = initialRun;
  let visited = 0;
  async function visit(step: Step) {
    if (++visited > 1000)
      throw new Error("Automation exceeded the execution step limit.");
    if (active.has(step.id))
      throw new Error("A workflow route loops back to " + step.label + ".");
    active.add(step.id);
    let branch: "yes" | "no" | undefined;
    switch (step.kind) {
      case "simulation":
        run = await actions.simulate();
        logs.push(run.completed + " entities completed");
        break;
      case "condition":
        if (!run) throw new Error("The condition needs a simulation result.");
        branch = run.averageWait > (step.threshold ?? 10) ? "yes" : "no";
        logs.push(step.label + " → " + branch);
        break;
      case "scenario":
        logs.push(actions.scenario());
        break;
      case "report":
        logs.push(actions.report(run));
        break;
      case "notification":
        actions.notify(step.label);
        logs.push("Workspace notification created");
        break;
      case "optimize":
        run = await actions.optimize(run);
        logs.push("Capacity test completed");
        break;
      default:
        logs.push(step.label);
    }
    for (const edge of connections.filter(
      (edge) => edge.source === step.id && (!branch || edge.branch === branch),
    )) {
      const target = byId.get(edge.target);
      if (target) await visit(target);
    }
    active.delete(step.id);
  }
  try {
    for (const edge of connections) {
      if (!byId.has(edge.source) || !byId.has(edge.target))
        throw new Error("Connect every automation route to an existing node.");
    }
    for (const step of steps.filter((item) => item.kind === "condition")) {
      const routes = connections.filter((edge) => edge.source === step.id);
      if (
        !Number.isFinite(step.threshold ?? 10) ||
        !routes.some((edge) => edge.branch === "yes") ||
        !routes.some((edge) => edge.branch === "no")
      )
        throw new Error(
          "Conditions need a finite threshold and both Yes and No routes.",
        );
    }
    if (steps.filter((step) => step.kind === "trigger").length !== 1)
      throw new Error("Use exactly one trigger per workflow.");
    const trigger = steps.find((step) => step.kind === "trigger");
    if (!trigger) throw new Error("Add a trigger to run this workflow.");
    await visit(trigger);
    return { status: "Completed", logs };
  } catch (error) {
    return {
      status: "Failed",
      logs: [
        ...logs,
        error instanceof Error ? error.message : "Execution failed.",
      ],
    };
  }
}
