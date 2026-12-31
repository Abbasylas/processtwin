import { describe, expect, it } from "vitest";
import { createExamples } from "./examples";
import type { ScenarioOutcome } from "./model";
import { describeOption, describeRun } from "./verdict";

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
const answer = (option: Partial<ScenarioOutcome>) =>
  describeOption(outcome(), outcome({ name: "Option", ...option }));

describe("plain-language answers", () => {
  it("states the gain and what it costs", () => {
    expect(
      answer({ completed: 150, averageWait: 2, waiting: 0, cost: 320 }),
    ).toBe(
      "“Option” finishes 50 more items (150 instead of 100) and cuts the average wait from 20.0 to 2.0 minutes, for $120.00 more a shift.",
    );
  });
  it("says plainly when a change is worse or pointless", () => {
    expect(answer({ completed: 80, averageWait: 35, cost: 180 })).toMatch(
      /20 fewer.*raises the average wait.*\$20\.00 less/,
    );
    expect(answer({})).toBe("“Option” makes no real difference.");
    expect(answer({ cost: 260 })).toBe(
      "“Option” changes neither the output nor the wait, for $60.00 more a shift.",
    );
  });
  it("says when an option faces extra demand", () => {
    const busier = {
      config: { minutes: 480, interval: 2, seed: 42 },
      completed: 140,
    };
    expect(describeOption(outcome(), outcome(busier))).toMatch(
      /^With an arrival every 2 minutes instead of 3/,
    );
  });
  it("mentions the leftover queue when the average wait hides it", () => {
    expect(answer({ completed: 130, waiting: 2 })).toMatch(
      /leaves 2 waiting instead of 30/,
    );
  });
  it("describes a single run", () => {
    expect(describeRun(createExamples().runs[0])).toMatch(
      /requests finished, and \d+ were still waiting at the end\. The longest queue/,
    );
  });
});
