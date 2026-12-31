import { outcomeDifferences } from "./comparison-report";
import { money } from "./format";
import type { Report, Run, ScenarioOutcome } from "./model";

type Comparison = NonNullable<Report["comparison"]>;

const minutes = (value: number) => value.toFixed(1);
/** Differences this small are noise, not a reason to choose a plan. */
const similar = (from: number, to: number, floor: number) =>
  Math.abs(to - from) <= Math.max(floor, Math.abs(from) * 0.01);

function changes(baseline: ScenarioOutcome, option: ScenarioOutcome) {
  const difference = outcomeDifferences(baseline, option);
  const direction = (from: number, to: number, floor: number) =>
    similar(from, to, floor) ? 0 : Math.sign(to - from);
  return {
    ...difference,
    output: direction(baseline.completed, option.completed, 0),
    wait: direction(baseline.averageWait, option.averageWait, 0.5),
    queue: direction(baseline.waiting, option.waiting, 1),
    spend: direction(baseline.cost, option.cost, 0.01),
  };
}

const joinAnd = (parts: string[]) =>
  parts.length < 2
    ? parts.join("")
    : parts.slice(0, -1).join(", ") + " and " + parts.at(-1);

/** What one option does compared with the current plan, in one sentence. */
export function describeOption(
  baseline: ScenarioOutcome,
  option: ScenarioOutcome,
) {
  const change = changes(baseline, option);
  const effects: string[] = [];
  if (change.output)
    effects.push(
      "finishes " +
        Math.abs(change.completed) +
        (change.output > 0 ? " more" : " fewer") +
        " (" +
        option.completed +
        " instead of " +
        baseline.completed +
        ")",
    );
  if (change.wait)
    effects.push(
      (change.wait < 0 ? "cuts" : "raises") +
        " the average wait from " +
        minutes(baseline.averageWait) +
        " to " +
        minutes(option.averageWait) +
        " minutes",
    );
  // The average wait ignores work that never started, so say so when only
  // the queue left at the end shows the effect.
  else if (change.queue)
    effects.push(
      "leaves " + option.waiting + " waiting instead of " + baseline.waiting,
    );
  const spend = change.spend
    ? "for " +
      money(Math.abs(change.cost)) +
      (change.spend > 0 ? " more" : " less")
    : "at about the same cost";
  const demand =
    option.config.interval !== baseline.config.interval
      ? "With an arrival every " +
        option.config.interval +
        " minutes instead of " +
        baseline.config.interval +
        ", “" +
        option.name +
        "” "
      : "“" + option.name + "” ";
  return (
    demand +
    (effects.length
      ? joinAnd(effects) + ", " + spend + "."
      : change.spend
        ? "changes neither output nor waiting, " + spend + "."
        : "makes no real difference.")
  );
}

/** The one-sentence answer to a comparison. */
export function comparisonVerdict({ baseline, scenarios }: Comparison) {
  // More arrivals finish more work without the plan being any better.
  const comparable = scenarios.filter(
    (option) => option.config.interval === baseline.config.interval,
  );
  if (!comparable.length)
    return "These options change how busy it gets, so compare them with each other rather than with the current plan.";
  const [best] = comparable
    .filter((option) => {
      const change = changes(baseline, option);
      return (
        change.output > 0 ||
        (change.output === 0 && (change.wait || change.queue) < 0)
      );
    })
    .sort(
      (a, b) =>
        b.completed - a.completed ||
        a.averageWait - b.averageWait ||
        a.waiting - b.waiting ||
        a.cost - b.cost,
    );
  if (best) return describeOption(baseline, best);
  if (comparable.length === 1) return describeOption(baseline, comparable[0]);
  return "None of these options improves on the current plan.";
}

/** What happened in a single run. */
export function describeRun(run: Run) {
  const waiting = run.frames.at(-1)?.waiting ?? 0;
  const start = run.completed + " finished";
  if (!waiting) return start + ", with nothing left waiting at the end.";
  return (
    start +
    ", and " +
    waiting +
    (waiting === 1 ? " was" : " were") +
    " still waiting at the end" +
    (run.bottleneck === "None observed"
      ? "."
      : ". The longest queue was at “" + run.bottleneck + "”.")
  );
}
