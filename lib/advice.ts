import { finance } from "./economics";
import { money, roundMoney } from "./format";
import type { Report, ScenarioOutcome, Settings } from "./model";
import { defaultSettings } from "./settings";
import { describeOption, similar } from "./verdict";

export type Comparison = NonNullable<Report["comparison"]>;
export type Advice = {
  /** The plan to go with; missing when the options cannot be ranked. */
  choice?: ScenarioOutcome;
  title: string;
  summary: string;
  /** What it does to the budget, and whether that pays off. */
  money: string[];
  cautions: string[];
  next: string[];
};

export const comparisonSettings = ({ baseline }: Comparison): Settings =>
  baseline.breakdown?.settings ?? defaultSettings;

/** Plans facing the same demand. More arrivals do not make a plan better. */
export const comparablePlans = ({ baseline, scenarios }: Comparison) => [
  baseline,
  ...scenarios.filter(
    (option) => option.config.interval === baseline.config.interval,
  ),
];

/** The average wait ignores work never started, so look at the queue too. */
const keepsUp = ({ completed, waiting }: ScenarioOutcome) =>
  waiting <= Math.max(2, (completed + waiting) * 0.05);

const goalOf = ({ goal, valuePerItem }: Settings) =>
  goal === "profit" && valuePerItem === undefined ? "keep-up" : goal;

/** The lowest score wins, but only by a margin worth changing plans for. */
function lowest(plans: ScenarioOutcome[], score: (plan: ScenarioOutcome) => number) {
  const best = plans.reduce((a, b) => (score(b) < score(a) ? b : a));
  // The current plan comes first, so near ties mean "do not change".
  return similar(score(best), score(plans[0]), 0.01) ? plans[0] : best;
}

export function choosePlan(comparison: Comparison): ScenarioOutcome | undefined {
  const all = comparablePlans(comparison);
  if (all.length < 2) return undefined;
  const settings = comparisonSettings(comparison);
  const { waitLimit } = settings;
  const allowed = all.filter(
    (plan) =>
      waitLimit === undefined ||
      (plan.averageWait <= waitLimit && keepsUp(plan)),
  );
  const plans = allowed.length ? allowed : all;
  const spend = (plan: ScenarioOutcome) => plan.cost + finance(plan, settings).lost;
  switch (goalOf(settings)) {
    case "profit":
      return lowest(plans, (plan) => -finance(plan, settings).result!);
    case "cost-each":
      return lowest(plans, (plan) => finance(plan, settings).each ?? Infinity);
    case "wait": {
      const fewest = Math.min(...plans.map((plan) => plan.waiting));
      const clear = plans.filter((plan) => plan.waiting <= fewest + 1);
      const shortest = Math.min(...clear.map((plan) => plan.averageWait));
      return lowest(
        clear.filter((plan) => plan.averageWait <= shortest + 0.5),
        spend,
      );
    }
    default: {
      const most = Math.max(...plans.map((plan) => plan.completed));
      const enough = plans.filter((plan) => plan.completed >= most * 0.98);
      const shortest = Math.min(...enough.map((plan) => plan.averageWait));
      return lowest(
        enough.filter(
          (plan) => plan.averageWait <= Math.max(waitLimit ?? 0, shortest + 5),
        ),
        spend,
      );
    }
  }
}

const reasons: Record<Settings["goal"], [change: string, keep: string]> = {
  "keep-up": [
    "It is the cheapest plan here that gets through the most work without a much longer wait.",
    "No option gets through more work or shortens the wait enough to justify its cost.",
  ],
  profit: [
    "It leaves the most money after costs.",
    "No option leaves clearly more money after costs.",
  ],
  "cost-each": [
    "It has the lowest cost for each finished item.",
    "No option clearly lowers the cost of each finished item.",
  ],
  wait: [
    "It leaves the shortest queue and wait. Where plans are equally quick, the cheaper one is chosen.",
    "No option clearly shortens the queue or the wait.",
  ],
};

/** Changes worth trying next, from how busy everything was. */
export function nextTests(outcome: ScenarioOutcome) {
  const tips: string[] = [];
  const backlog = !keepsUp(outcome);
  for (const item of outcome.breakdown?.resources ?? []) {
    const busy = Math.round(item.busy * 100) + "%";
    if (item.ranOut)
      tips.push("Test more “" + item.name + "”. It ran out before the shift ended.");
    else if (item.kind === "Inventory") continue;
    else if (item.busy >= 0.9 && backlog)
      tips.push(
        "Test one more “" + item.name + "”. It was in use " + busy +
          " of the shift while work queued.",
      );
    else if (item.busy <= 0.5 && item.capacity > 1 && item.paid === "shift")
      tips.push(
        "Test one fewer “" + item.name + "”. You pay for the whole shift, but it was in use only " +
          busy + " of it.",
      );
  }
  if (!backlog)
    tips.push(
      "Test a busier day, such as an arrival every " +
        Math.max(0.25, Math.round(outcome.config.interval * 3) / 4) +
        " minutes instead of " + outcome.config.interval + ", to see how much room is left.",
    );
  return tips.slice(0, 3);
}

export function advise(comparison: Comparison): Advice {
  const { baseline, scenarios, checks } = comparison;
  const settings = comparisonSettings(comparison);
  const { currency, itemName, workdays, valuePerItem, waitLimit } = settings;
  const cash = (value: number) => money(value, currency);
  const choice = choosePlan(comparison);
  if (!choice)
    return {
      title: "No plan to recommend yet",
      summary:
        "These options change how busy it gets, so they show how the current plan copes with other days. Add an option with today’s demand to get a recommendation.",
      money: [],
      cautions: [],
      next: nextTests(baseline),
    };

  const changed = choice !== baseline;
  const [change, keep] = reasons[goalOf(settings)];
  const budget: string[] = [];
  const cautions: string[] = [];
  const extra = choice.cost - baseline.cost;
  if (changed && !similar(baseline.cost, choice.cost, 0.01))
    budget.push(
      "It costs " + cash(Math.abs(extra)) + (extra > 0 ? " more" : " less") +
        " a shift: " + cash(choice.cost) + " instead of " + cash(baseline.cost) +
        ". Over " + workdays + " working days that is about " +
        roundMoney(Math.abs(extra) * workdays, currency) + " a month.",
    );
  const now = finance(baseline, settings);
  const then = finance(choice, settings);
  if (then.result !== undefined && now.result !== undefined)
    budget.push(
      "At " + cash(valuePerItem!) + " for each of the finished " + itemName + ", " +
        (changed
          ? "it leaves " + cash(then.result) + " a shift after costs, instead of " + cash(now.result) + "."
          : "it leaves " + cash(then.result) + " a shift after costs."),
    );
  else if (changed && extra > 0 && choice.completed > baseline.completed)
    budget.push(
      "The " + (choice.completed - baseline.completed) + " extra " + itemName +
        " cost " + cash(extra / (choice.completed - baseline.completed)) +
        " each. The change pays for itself if each is worth more than that to you.",
    );

  if (waitLimit !== undefined && (choice.averageWait > waitLimit || !keepsUp(choice)))
    cautions.push(
      "No plan here keeps the wait within your limit of " + waitLimit +
        " minutes for nearly all " + itemName + ".",
    );
  if (!keepsUp(choice))
    cautions.push(
      choice.waiting + " " + itemName + " are still waiting at the end of the shift.",
    );
  if (settings.goal === "profit" && valuePerItem === undefined)
    cautions.push(
      "Your goal is the most money after costs, but the project does not say what a finished item is worth. This advice looks for the cheapest way to keep up instead.",
    );
  if (checks && checks.tried > 1) {
    if (checks.agreed < checks.tried)
      cautions.push(
        "This is a close call: the same plan came out best on only " + checks.agreed +
          " of " + checks.tried + " simulated days.",
      );
  } else
    cautions.push(
      "This rests on one simulated day. Another day could turn out differently.",
    );
  if (!baseline.breakdown)
    cautions.push(
      "This report was made before staff were costed for their whole shift, so its costs are too low. Compare again for current figures.",
    );
  if (scenarios.some((option) => option.config.interval !== baseline.config.interval))
    cautions.push(
      "Options with a different number of arrivals are left out of the recommendation. They show other days, not better plans.",
    );
  return {
    choice,
    title: changed ? "Choose “" + choice.name + "”" : "Keep the current plan",
    summary: changed
      ? describeOption(baseline, choice, settings, false) + " " + change
      : keep,
    money: budget,
    cautions,
    next: nextTests(choice),
  };
}
