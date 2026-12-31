import { outcomeDifferences } from "./comparison-report";
import { money } from "./format";
import type { Run, ScenarioOutcome } from "./model";
import { defaultSettings } from "./settings";

const minutes = (value: number) => value.toFixed(1);
/** Differences this small are noise, not a reason to choose a plan. */
export const similar = (from: number, to: number, floor: number) =>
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
  { currency, itemName } = defaultSettings,
  /** Leave the cost out where it is explained separately. */
  withCost = true,
) {
  const change = changes(baseline, option);
  const effects: string[] = [];
  if (change.output)
    effects.push(
      "finishes " +
        Math.abs(change.completed) +
        (change.output > 0 ? " more " : " fewer ") +
        itemName +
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
      "leaves " + (option.waiting || "none") + " waiting instead of " + baseline.waiting,
    );
  const spend = change.spend
    ? "for " +
      money(Math.abs(change.cost), currency) +
      (change.spend > 0 ? " more" : " less") +
      " a shift"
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
      ? joinAnd(effects) + (withCost ? ", " + spend : "") + "."
      : change.spend
        ? "changes neither the output nor the wait" +
          (withCost ? ", " + spend : "") +
          "."
        : "makes no real difference.")
  );
}

/** What happened in a single run. */
export function describeRun(run: Run) {
  const waiting = run.frames.at(-1)?.waiting ?? 0;
  const start =
    run.completed +
    " " +
    (run.breakdown?.settings ?? defaultSettings).itemName +
    " finished";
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
