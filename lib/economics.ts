import { money } from "./format";
import type { Breakdown, ScenarioOutcome, Settings } from "./model";

/** What a plan costs and brings in over one shift. */
export function finance(
  outcome: Pick<ScenarioOutcome, "cost" | "completed" | "waiting">,
  settings: Settings,
) {
  const lost = outcome.waiting * (settings.lossPerWaiting ?? 0);
  const earned =
    settings.valuePerItem === undefined
      ? undefined
      : outcome.completed * settings.valuePerItem;
  return {
    each: outcome.completed ? outcome.cost / outcome.completed : undefined,
    earned,
    lost,
    /** Left after costs; unknown until somebody says what an item is worth. */
    result: earned === undefined ? undefined : earned - outcome.cost - lost,
  };
}

const plain = (value: number) => String(Number(value.toFixed(1)));

/** Every cost of a run with the sum behind it, so it can be checked by hand. */
export function costLines({ resources, fixed, settings }: Breakdown, minutes: number) {
  const rate = (value: number) => money(value, settings.currency);
  return [
    ...resources.map((item) => ({
      id: item.id,
      label: item.name,
      amount: item.cost,
      how:
        (item.kind === "Inventory"
          ? item.used + " used × " + rate(item.rate)
          : item.paid === "shift"
            ? item.capacity + " × " + plain(minutes / 60) + " h × " + rate(item.rate)
            : plain(item.used / 60) + " h in use × " + rate(item.rate)) +
        (item.kind === "People" && settings.payrollExtra
          ? " + " + settings.payrollExtra + "%"
          : ""),
      busy: item.kind === "Inventory" ? undefined : item.busy,
    })),
    ...(fixed
      ? [{ id: "fixed", label: "Other costs", amount: fixed, how: "", busy: undefined }]
      : []),
  ];
}
