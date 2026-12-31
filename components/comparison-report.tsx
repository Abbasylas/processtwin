"use client";
import type { Report, ScenarioOutcome } from "@/lib/model";
import { money, shortDate } from "@/lib/repository";
import {
  downloadComparison,
  outcomeDifferences,
} from "@/lib/comparison-report";
import { Button } from "./ui/button";

function signed(value: number, digits = 1) {
  const rounded = Number(value.toFixed(digits));
  return (rounded > 0 ? "+" : "") + rounded.toFixed(digits);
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
    : "No completions";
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
  return (
    <article className="panel project-card section-gap report-detail comparison-report">
      <h2>{report.name}</h2>
      <p>
        {organization} · {shortDate(report.created)}
      </p>
      <h3>Baseline and experiment</h3>
      <p>
        The baseline is the saved {comparison.projectName} process at the time
        of the comparison, with an arrival every {baseline.config.interval}{" "}
        minutes. Every run uses a {baseline.config.minutes}-minute horizon and
        seed {baseline.config.seed}. Arrival rates and the selected resource can
        differ between scenarios, as shown below.
      </p>
      <div className="demo-results">
        <div>
          <span>Baseline completed</span>
          <strong>{baseline.completed}</strong>
          <small>{baseline.averageWait.toFixed(1)} min average wait</small>
        </div>
        <div>
          <span>Baseline cost</span>
          <strong>{money(baseline.cost)}</strong>
          <small>{unitCost(baseline)} per completion</small>
        </div>
      </div>
      <h3>Scenario differences</h3>
      <p>
        Each change is measured against the baseline. Utilization changes are
        percentage points.
      </p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Plan</th>
              <th>Completed</th>
              <th>Mean wait</th>
              <th>Utilization</th>
              <th>Operating cost</th>
              <th>Cost / completion</th>
              <th>Waiting at end</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Baseline</strong>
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
                      {signed(difference.utilizationPoints)} pp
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
                        ? "No comparable unit cost"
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
      <h3>What changed and what happened</h3>
      <div className="comparison-findings">
        {scenarios.map((item) => {
          const difference = outcomeDifferences(baseline, item);
          const changed = item.resources.filter(
            (resource) =>
              baseline.resources.find((original) => original.id === resource.id)
                ?.capacity !== resource.capacity,
          );
          return (
            <section key={item.runId}>
              <h4>{item.name}</h4>
              <p>
                Arrival interval {baseline.config.interval} →{" "}
                {item.config.interval} min.{" "}
                {changed.length
                  ? changed
                      .map(
                        (resource) =>
                          resource.name +
                          " " +
                          (baseline.resources.find(
                            (original) => original.id === resource.id,
                          )?.capacity ?? "not present") +
                          " → " +
                          resource.capacity,
                      )
                      .join(" · ")
                  : "Resource capacities and starting stock match the baseline."}
              </p>
              <p>
                Completed output changes by {signed(difference.completed, 0)}{" "}
                entities and mean wait by {signed(difference.averageWait)}{" "}
                minutes. Operating cost changes by {signedCost(difference.cost)}
                . The observed bottleneck is {item.bottleneck}; {item.waiting}{" "}
                entities remain waiting.
              </p>
            </section>
          );
        })}
      </div>
      <h3>How to use this report</h3>
      <p>
        Compare output and waiting time with the cost required to achieve them.
        More capacity can improve throughput while increasing operating cost. A
        change with similar output may leave the main bottleneck untouched.
        Average wait covers activities that started; unfinished queues are shown
        separately. Costs include busy resource time and consumed stock.
      </p>
      <p>
        This report preserves the run results and input settings from this
        comparison. Later edits to scenarios or the project do not change these
        saved results. Validate the model assumptions against your operation
        before acting on them.
      </p>
      <div className="inline-actions print-hidden">
        <Button variant="outline" onClick={() => downloadComparison(report)}>
          Export comparison CSV
        </Button>
        <Button onClick={() => window.print()}>Print report / save PDF</Button>
      </div>
    </article>
  );
}
