import { costLines, finance } from "@/lib/economics";
import { money } from "@/lib/format";
import { CostExplainer } from "./cost-explainer";
import type { Breakdown, ScenarioOutcome } from "@/lib/model";

type Plan = Pick<
  ScenarioOutcome,
  "name" | "cost" | "completed" | "waiting" | "config"
> & { breakdown: Breakdown };

/** Every cost side by side, with the sum behind each amount. */
export function CostTable({ plans }: { plans: Plan[] }) {
  const { settings } = plans[0].breakdown;
  const cash = (value: number) => money(value, settings.currency);
  const columns = plans.map((plan) => ({
    plan,
    lines: costLines(plan.breakdown, plan.config.minutes),
    finance: finance(plan, settings),
  }));
  const rows = new Map(
    columns.flatMap(({ lines }) => lines.map((line) => [line.id, line.label])),
  );
  return (
    <div className="table-scroll cost-table">
      <table>
        <thead>
          <tr>
            <th>Per shift</th>
            {plans.map((plan, index) => (
              <th key={index}>{plan.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rows].map(([id, label]) => (
            <tr key={id}>
              <td>{label}</td>
              {columns.map(({ lines }, index) => {
                const line = lines.find((item) => item.id === id);
                return (
                  <td key={index}>
                    {line ? cash(line.amount) : "None"}
                    {line?.how && (
                      <small className="report-delta">
                        {line.how}
                        {line.busy !== undefined &&
                          ", " + Math.round(line.busy * 100) + "% in use"}
                      </small>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="total">
            <td>Total cost</td>
            {plans.map((plan, index) => (
              <td key={index}>{cash(plan.cost)}</td>
            ))}
          </tr>
          {settings.valuePerItem !== undefined && (
            <tr>
              <td>Earned from finished {settings.itemName}</td>
              {columns.map(({ plan, finance }, index) => (
                <td key={index}>
                  {cash(finance.earned!)}
                  <small className="report-delta">
                    {plan.completed} × {cash(settings.valuePerItem!)}
                  </small>
                </td>
              ))}
            </tr>
          )}
          {!!settings.lossPerWaiting && (
            <tr>
              <td>Lost on {settings.itemName} left waiting</td>
              {columns.map(({ plan, finance }, index) => (
                <td key={index}>
                  {cash(finance.lost)}
                  <small className="report-delta">
                    {plan.waiting} × {cash(settings.lossPerWaiting!)}
                  </small>
                </td>
              ))}
            </tr>
          )}
          {settings.valuePerItem !== undefined && (
            <tr className="total">
              <td>Left after costs</td>
              {columns.map(({ finance }, index) => (
                <td key={index}>{cash(finance.result!)}</td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      <CostExplainer />
    </div>
  );
}
