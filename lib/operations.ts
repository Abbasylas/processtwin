import { executeAutomation } from "./automation";
import { defaultConfig, uid, type Automation, type Run } from "./model";
import { useRepository } from "./repository";
import { runInWorker } from "./run-worker";

export async function runAutomation(workflow: Automation, initialRun?: Run) {
  const repository = useRepository.getState();
  const project = repository.projects.find(
    (item) => item.id === workflow.projectId,
  );
  if (!project) throw new Error("The automation project is unavailable.");
  const result = await executeAutomation(
    workflow,
    {
      simulate: async () => {
        const run = await runInWorker(project, defaultConfig, workflow.name);
        repository.save("runs", run);
        return run;
      },
      optimize: async (baseline) => {
        const config = baseline?.config ?? defaultConfig;
        const candidates = await Promise.all(
          [1, 2].map((increase) =>
            runInWorker(
              {
                ...project,
                resources: project.resources.map((resource) => ({
                  ...resource,
                  capacity: resource.capacity + increase,
                })),
              },
              config,
              workflow.name + " capacity +" + increase,
            ),
          ),
        );
        candidates.forEach((run) => repository.save("runs", run));
        return candidates.sort(
          (a, b) => b.completed - a.completed || a.averageWait - b.averageWait,
        )[0];
      },
      scenario: () => {
        repository.save("scenarios", {
          id: uid(),
          projectId: project.id,
          name: workflow.name,
          interval: initialRun?.config.interval ?? 3,
          capacity: (project.resources[0]?.capacity ?? 1) + 1,
        });
        return "Scenario created";
      },
      report: (run) => {
        const source =
          run ?? repository.runs.find((item) => item.projectId === project.id);
        if (!source)
          throw new Error("Run a simulation before generating a report.");
        repository.save("reports", {
          id: uid(),
          runId: source.id,
          name: workflow.name + " report",
          created: new Date().toISOString(),
        });
        return "Report generated";
      },
      notify: (text) =>
        repository.save("notices", {
          id: uid(),
          text,
          created: new Date().toISOString(),
          read: false,
        }),
    },
    initialRun,
  );
  repository.save("executions", {
    id: uid(),
    automationId: workflow.id,
    name: workflow.name,
    created: new Date().toISOString(),
    ...result,
  });
  return result;
}

export async function dispatchSimulationCompleted(run: Run) {
  const workflows = useRepository
    .getState()
    .automations.filter(
      (workflow) =>
        workflow.enabled &&
        workflow.trigger === "Simulation completed" &&
        workflow.projectId === run.projectId,
    );
  for (const workflow of workflows) await runAutomation(workflow, run);
}
