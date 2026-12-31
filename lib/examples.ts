import type { Comparison } from "./advice";
import { checkAdvice } from "./advice-check";
import { createComparisonReport } from "./comparison-report";
import { createDecisionDemos } from "./demos";
import { uid } from "./model";

// The examples never change, so their advice is only tested once.
const checked = new Map<string, Comparison["checks"]>();

/**
 * The worked examples with new ids and recent dates. The originals use fixed
 * ids, which could only be stored once across all workspaces.
 */
export function createExamples(now = new Date(), newId: () => string = uid) {
  const demos = createDecisionDemos();
  const ids = new Map<string, string>();
  const fresh = (id: string) => {
    if (!ids.has(id)) ids.set(id, newId());
    return ids.get(id)!;
  };
  // Keep the prepared order: earlier entries are slightly older.
  const at = (index: number) =>
    new Date(now.getTime() - (demos.runs.length - index) * 60_000);
  const examples = {
    projects: demos.projects.map((project) => ({
      ...project,
      id: fresh(project.id),
      demo: project.demo && {
        ...project.demo,
        baselineScenarioId: fresh(project.demo.baselineScenarioId),
        alternativeScenarioId: fresh(project.demo.alternativeScenarioId),
      },
    })),
    scenarios: demos.scenarios.map((scenario) => ({
      ...scenario,
      id: fresh(scenario.id),
      projectId: fresh(scenario.projectId),
      runId: scenario.runId && fresh(scenario.runId),
    })),
    runs: demos.runs.map((run, index) => ({
      ...run,
      id: fresh(run.id),
      projectId: fresh(run.projectId),
      created: at(index).toISOString(),
    })),
    automations: demos.automations.map((automation) => ({
      ...automation,
      id: fresh(automation.id),
      projectId: fresh(automation.projectId),
    })),
  };
  // Each example opens with a finished comparison. Its first scenario is the
  // plan as it stands, so that run is the baseline.
  const reports = examples.projects.map((project) => {
    const results = examples.scenarios
      .filter((scenario) => scenario.projectId === project.id)
      .map((scenario) => ({
        scenario,
        result: examples.runs.find((run) => run.id === scenario.runId)!,
      }));
    const baseline = results.find(
      ({ scenario }) => scenario.id === project.demo?.baselineScenarioId,
    )!;
    const options = results.filter((item) => item !== baseline);
    const created = createComparisonReport(project, baseline.result, options);
    const comparison = created.comparison!;
    if (!checked.has(project.name))
      checked.set(
        project.name,
        checkAdvice(
          project,
          options.map((item) => item.scenario),
          comparison,
        ),
      );
    return {
      ...created,
      comparison: { ...comparison, checks: checked.get(project.name) },
      id: newId(),
      projectId: project.id,
      created: now.toISOString(),
    };
  });
  return { ...examples, reports };
}
