import { describe, expect, it } from "vitest";
import { createExamples } from "./examples";
import type { ScenarioOutcome } from "./model";
import { comparisonVerdict, describeOption, describeRun } from "./verdict";

const outcome = (changes: Partial<ScenarioOutcome> = {}): ScenarioOutcome => ({
  runId: "run",
  name: "Current plan",
  config: { minutes: 480, interval: 3, seed: 42 },
  resources: [],
  completed: 100,
  averageWait: 20,
  utilization: 0.9,
  cost: 200,
  waiting: 30,
  bottleneck: "Desk",
  ...changes,
});
const answer = (...options: Partial<ScenarioOutcome>[]) =>
  comparisonVerdict({
    projectId: "p",
    projectName: "P",
    baseline: outcome(),
    scenarios: options.map((option) => outcome({ name: "Option", ...option })),
  });

describe("plain-language answers", () => {
  it("states the gain and what it costs", () => {
    expect(
      answer({ completed: 150, averageWait: 2, waiting: 0, cost: 320 }),
    ).toBe(
      "“Option” finishes 50 more (150 instead of 100) and cuts the average wait from 20.0 to 2.0 minutes, for $120.00 more.",
    );
  });
  it("says plainly when a change is worse or pointless", () => {
    expect(answer({ completed: 80, averageWait: 35, cost: 180 })).toMatch(
      /20 fewer.*raises the average wait.*\$20\.00 less/,
    );
    expect(answer({})).toBe("“Option” makes no real difference.");
    expect(answer({ cost: 260 })).toBe(
      "“Option” changes neither output nor waiting, for $60.00 more.",
    );
    expect(answer({}, { completed: 90 })).toBe(
      "None of these options improves on the current plan.",
    );
  });
  it("does not credit a plan for extra demand", () => {
    const busier = {
      config: { minutes: 480, interval: 2, seed: 42 },
      completed: 140,
    };
    expect(answer(busier)).toMatch(/compare them with each other/);
    expect(answer(busier, { completed: 110, name: "Extra desk" })).toMatch(
      /^“Extra desk”/,
    );
    expect(describeOption(outcome(), outcome(busier))).toMatch(
      /^With an arrival every 2 minutes instead of 3/,
    );
  });
  it("mentions the leftover queue when the average wait hides it", () => {
    expect(answer({ completed: 130, waiting: 2 })).toMatch(
      /leaves 2 waiting instead of 30/,
    );
  });
  it("finds the change that helps in every prepared example", () => {
    const { reports } = createExamples();
    const answers = reports.map((report) =>
      comparisonVerdict(report.comparison!),
    );
    expect(answers[0]).toMatch(/^“Two specialists” finishes/);
    expect(answers[1]).toMatch(/^“180 boxes” finishes/);
    expect(answers[2]).toMatch(/^“Two reviewers” finishes/);
  });
  it("describes a single run", () => {
    expect(describeRun(createExamples().runs[0])).toMatch(
      /finished, and \d+ were still waiting at the end\. The longest queue/,
    );
  });
});
