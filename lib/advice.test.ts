import { describe, expect, it } from "vitest";
import { advise } from "./advice";
import { costLines } from "./economics";
import { createExamples } from "./examples";
import type { ScenarioOutcome, Settings } from "./model";
import { defaultSettings, shiftOf } from "./settings";
import { simulate } from "./simulation";

const plan = (
  changes: Partial<ScenarioOutcome>,
  settings: Partial<Settings> = {},
): ScenarioOutcome => ({
  runId: "run",
  name: "Current plan",
  config: { minutes: 480, interval: 3, seed: 42 },
  resources: [],
  completed: 100,
  averageWait: 20,
  utilization: 0.9,
  cost: 200,
  waiting: 60,
  bottleneck: "Desk",
  breakdown: {
    settings: { ...defaultSettings, ...settings },
    fixed: 0,
    resources: [],
  },
  ...changes,
});
const advice = (
  settings: Partial<Settings>,
  ...options: Partial<ScenarioOutcome>[]
) =>
  advise({
    projectId: "p",
    projectName: "P",
    baseline: plan({}, settings),
    scenarios: options.map((option, index) =>
      plan({ scenarioId: "s" + index, ...option }, settings),
    ),
    checks: { tried: 5, agreed: 5 },
  });
const two = { name: "Two", completed: 158, waiting: 2, averageWait: 2, cost: 400 };
const three = { name: "Three", completed: 159, waiting: 1, averageWait: 0, cost: 600 };

describe("recommendations", () => {
  it("prefers the cheapest plan that keeps up over a slightly better one", () => {
    const { title, money } = advice({}, two, three);
    expect(title).toBe("Choose “Two”");
    expect(money[0]).toBe(
      "It costs $200.00 more a shift: $400.00 instead of $200.00. Over 21 working days that is about $4,200 a month.",
    );
    // 200 more for 58 extra items.
    expect(money[1]).toContain("$3.45 each");
  });
  it("follows the goal the company chose", () => {
    expect(advice({ goal: "wait" }, two, three).title).toBe("Choose “Three”");
    expect(advice({ goal: "cost-each" }, two, three).title).toBe(
      "Keep the current plan",
    );
    const profit = (valuePerItem: number) =>
      advice({ goal: "profit", valuePerItem }, two, three);
    expect(profit(3).title).toBe("Keep the current plan");
    expect(profit(4).title).toBe("Choose “Two”");
    expect(profit(4).money.join()).toContain(
      "leaves $232.00 a shift after costs, instead of $200.00",
    );
  });
  it("respects the wait limit and says when no plan meets it", () => {
    const slow = { ...two, averageWait: 12 };
    expect(advice({ waitLimit: 15 }, slow, three).title).toBe("Choose “Two”");
    expect(advice({ waitLimit: 5 }, slow, three).title).toBe("Choose “Three”");
    expect(advice({ waitLimit: 5 }, slow).cautions.join()).toMatch(
      /within your limit of 5 minutes/,
    );
  });
  it("does not accept a short wait that hides work never started", () => {
    const stuck = { name: "Stuck", completed: 40, waiting: 120, averageWait: 0 };
    expect(advice({ waitLimit: 5, goal: "cost-each" }, stuck, two).title).toBe(
      "Choose “Two”",
    );
  });
  it("never ranks a busier day as a better plan", () => {
    const busier = {
      ...two,
      config: { minutes: 480, interval: 2, seed: 42 },
    };
    expect(advice({}, busier).choice).toBeUndefined();
    expect(advice({}, busier, { cost: 260 }).title).toBe(
      "Keep the current plan",
    );
  });
  it("gives sound advice for every prepared example", () => {
    const { reports } = createExamples();
    const results = reports.map(({ comparison }) => advise(comparison!));
    expect(results.map((item) => item.title)).toEqual([
      "Choose “Two specialists”",
      "Choose “180 boxes”",
      "Choose “Two reviewers”",
    ]);
    for (const { comparison } of reports)
      expect(comparison!.checks).toEqual({ tried: 5, agreed: 5 });
  });
});

describe("costs", () => {
  it("charges staff for the shift, extras included, and adds up", () => {
    const [support] = createExamples().projects;
    const cost = (settings: Partial<Settings>, paid?: "busy") => {
      const project = {
        ...support,
        settings: { ...support.settings!, ...settings },
        resources: support.resources.map((item) => ({
          ...item,
          capacity: 2,
          paid,
        })),
      };
      const run = simulate(project, shiftOf(project));
      const lines = costLines(run.breakdown!, run.config.minutes);
      expect(lines.reduce((sum, line) => sum + line.amount, 0)).toBeCloseTo(
        run.cost,
      );
      return run.cost;
    };
    expect(cost({})).toBeCloseTo(480);
    expect(cost({ payrollExtra: 25, fixedCost: 100 })).toBeCloseTo(700);
    expect(cost({}, "busy")).toBeLessThan(480);
  });
});
