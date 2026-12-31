"use client";
import type { Report, ScenarioOutcome } from "@/lib/model";
import { money } from "@/lib/format";
import {
  downloadComparison,
  outcomeDifferences,
} from "@/lib/comparison-report";
import { comparisonVerdict, describeOption } from "@/lib/verdict";
import { LocalDate } from "./patterns";
import { Button } from "./ui/button";

function signed(value: number, digits = 1) {
  const rounded = Number(value.toFixed(digits));
  return (
    (rounded > 0 ? "+" : rounded < 0 ? "−" : "") +
    Math.abs(rounded).toFixed(digits)
  );
}
function signedCost(value: number) {
  const rounded = Number(value.toFixed(2));
  return (
    (rounded > 0 ? "+" : rounded < 0 ? "−" : "") + money(Math.abs(rounded))
  );
}
function unitCost(outcome: ScenarioOutcome) {
  return outcome.completed
    ? money(outcome.cost / outcome.completed)
    : "None finished";
}

export function ComparisonReport({
  report,
  organization,
}: {
  report: Report;
  organization: string;
}) {
  const comparison = report.comparison;
  if (!comparison) return null;
  const { baseline, scenarios } = comparison;
  const answer = comparisonVerdict(comparison);
  return (
    <article className="report-detail comparison-report">
      <p className="muted">
        {organization}, <LocalDate value={report.created} />
      </p>
      <h2>{report.name}</h2>
      <p className="answer">{answer}</p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Plan</th>
              <th>Completed</th>
              <th>Average wait</th>
              <th>Time in use</th>
              <th>Cost</th>
              <th>Cost each</th>
              <th>Left waiting</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Current plan</strong>
              </td>
              <td>{baseline.completed}</td>
              <td>{baseline.averageWait.toFixed(1)} min</td>
              <td>{(baseline.utilization * 100).toFixed(1)}%</td>
              <td>{money(baseline.cost)}</td>
              <td>{unitCost(baseline)}</td>
              <td>{baseline.waiting}</td>
            </tr>
            {scenarios.map((item) => {
              const difference = outcomeDifferences(baseline, item);
              return (
                <tr key={item.runId}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>
                    {item.completed}
                    <small className="report-delta">
                      {signed(difference.completed, 0)}
                    </small>
                  </td>
                  <td>
                    {item.averageWait.toFixed(1)} min
                    <small className="report-delta">
                      {signed(difference.averageWait)} min
                    </small>
                  </td>
                  <td>
                    {(item.utilization * 100).toFixed(1)}%
                    <small className="report-delta">
                      {signed(difference.utilizationPoints)} points
                    </small>
                  </td>
                  <td>
                    {money(item.cost)}
                    <small className="report-delta">
                      {signedCost(difference.cost)}
                    </small>
                  </td>
                  <td>
                    {unitCost(item)}
                    <small className="report-delta">
                      {difference.costPerCompletion === null
                        ? ""
                        : signedCost(difference.costPerCompletion)}
                    </small>
                  </td>
                  <td>
                    {item.waiting}
                    <small className="report-delta">
                      {signed(difference.waiting, 0)}
                    </small>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h3>What was changed</h3>
      <div className="comparison-findings">
        {scenarios.map((item) => {
          const changed = item.resources.flatMap((resource) => {
            const before = baseline.resources.find(
              (original) => original.id === resource.id,
            )?.capacity;
            return before === resource.capacity
              ? []
              : [resource.name + ": " + (before ?? 0) + " → " + resource.capacity];
          });
          if (item.config.interval !== baseline.config.interval)
            changed.push(
              "Minutes between arrivals: " +
                baseline.config.interval +
                " → " +
                item.config.interval,
            );
          return (
            <section key={item.runId}>
              <h4>{item.name}</h4>
              <p className="muted">
                {changed.join(", ") || "Same settings as the current plan"}
              </p>
              {describeOption(baseline, item) !== answer && (
                <p>{describeOption(baseline, item)}</p>
              )}
            </section>
          );
        })}
      </div>
      <h3>How this was measured</h3>
      <p>
        Each plan ran for {baseline.config.minutes} simulated minutes with
        random seed {baseline.config.seed}. The current plan had an arrival
        every {baseline.config.interval} minutes. The average wait counts only
        work that was started; work never reached is under “Left waiting”. Cost
        covers busy hours and stock used.
      </p>
      <p className="muted">
        This report keeps the figures from the day it was made, even if the
        project changes later. Check the inputs against your real process before
        acting on them.
      </p>
      <div className="inline-actions print-hidden">
        <Button variant="outline" onClick={() => downloadComparison(report)}>
          Export CSV
        </Button>
        <Button onClick={() => window.print()}>Print or save as PDF</Button>
      </div>
    </article>
  );
}
