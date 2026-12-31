import { choosePlan, type Comparison } from "./advice";
import { createComparisonReport } from "./comparison-report";
import type { Project, RunConfig, Scenario } from "./model";
import { applyScenario } from "./scenario-model";
import { simulate } from "./simulation";

/**
 * Repeats a comparison on other random days and counts how often the same plan
 * wins. Large models stop early rather than keep somebody waiting.
 */
export function checkAdvice(
  project: Project,
  scenarios: Scenario[],
  comparison: Comparison,
  { days = 5, budget = 3000 } = {},
): NonNullable<Comparison["checks"]> {
  const winner = (item: Comparison) => choosePlan(item)?.scenarioId;
  const expected = winner(comparison);
  const checks = { tried: 1, agreed: 1 };
  const started = performance.now();
  const day = (model: Project, config: RunConfig) => ({
    ...simulate(model, config),
    id: "",
    name: "",
    created: "",
  });
  for (let index = 1; index < days; index++) {
    // Leave room for one more round of the same length.
    const spent = performance.now() - started;
    if (spent + spent / Math.max(1, index - 1) > budget) break;
    const config = {
      ...comparison.baseline.config,
      seed: comparison.baseline.config.seed + index,
    };
    const again = createComparisonReport(
      project,
      day(project, config),
      scenarios.map((scenario) => ({
        scenario,
        result: day(applyScenario(project, scenario), {
          ...config,
          interval: scenario.interval,
        }),
      })),
    ).comparison!;
    checks.tried++;
    if (winner(again) === expected) checks.agreed++;
  }
  return checks;
}
