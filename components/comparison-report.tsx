"use client";
import type { Report, ScenarioOutcome } from "@/lib/model";
import { money } from "@/lib/format";
import { downloadComparison } from "@/lib/comparison-report";
import { advise, comparablePlans, comparisonSettings } from "@/lib/advice";
import { finance } from "@/lib/economics";
import { goals } from "@/lib/settings";
import { describeOption } from "@/lib/verdict";
import { CostTable } from "./cost-table";
import { LocalDate } from "./patterns";
import { Button } from "./ui/button";

/** One column of the comparison: how to read, show and rank a value. */
type Measure = {
  label: string;
  value: (plan: ScenarioOutcome) => number | undefined;
  show: (value: number) => string;
  best: "low" | "high";
};

export function ComparisonReport({
  report,
  organization,
}: {
  report: Report;
  organization: string;
}) {
  const comparison = report.comparison;
  if (!comparison) return null;
  const { baseline, scenarios, checks } = comparison;
  const settings = comparisonSettings(comparison);
  const advice = advise(comparison);
  const plans = [baseline, ...scenarios];
  const comparable = comparablePlans(comparison);
  const cash = (value: number) => money(value, settings.currency);
  const measures: Measure[] = [
    {
      label: "Finished",
      value: (plan) => plan.completed,
      show: (value) => value.toFixed(0),
      best: "high",
    },
    {
      label: "Left waiting",
      value: (plan) => plan.waiting,
      show: (value) => value.toFixed(0),
      best: "low",
    },
    {
      label: "Average wait",
      value: (plan) => plan.averageWait,
      show: (value) => value.toFixed(1) + " min",
      best: "low",
    },
    {
      label: "Cost per shift",
      value: (plan) => plan.cost,
      show: cash,
      best: "low",
    },
    {
      label: "Cost for each finished",
      value: (plan) => finance(plan, settings).each,
      show: cash,
      best: "low",
    },
  ];
  if (settings.valuePerItem !== undefined)
    measures.push({
      label: "Left after costs",
      value: (plan) => finance(plan, settings).result,
      show: cash,
      best: "high",
    });
  const best = measures.map((measure) => {
    const shown = comparable.flatMap((plan) => {
      const value = measure.value(plan);
      return value === undefined ? [] : [measure.show(value)];
    });
    const values = comparable.flatMap((plan) => measure.value(plan) ?? []);
    // When every plan does equally well there is nothing to point out.
    if (new Set(shown).size < 2) return undefined;
    return measure.show(
      measure.best === "low" ? Math.min(...values) : Math.max(...values),
    );
  });
  const costed = plans.flatMap((plan) =>
    plan.breakdown ? [{ ...plan, breakdown: plan.breakdown }] : [],
  );
  return (
    <article className="report-detail comparison-report">
      <p className="muted">
        {organization}, <LocalDate value={report.created} />
      </p>
      <h2>{report.name}</h2>
      <section className="advice" aria-label="Recommendation">
        <p className="muted">Recommendation</p>
        <h3 className="answer">{advice.title}</h3>
        <p>{advice.summary}</p>
        {advice.money.map((text) => (
          <p key={text}>{text}</p>
        ))}
        {checks && checks.tried > 1 && checks.agreed === checks.tried && (
          <p>
            The same plan came out best on all {checks.tried} simulated days
            tested.
          </p>
        )}
      </section>
      {!!advice.cautions.length && (
        <>
          <h3>Before you decide</h3>
          <ul className="notes">
            {advice.cautions.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </>
      )}
      <h3>How the plans compare</h3>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Plan</th>
              {measures.map((measure) => (
                <th key={measure.label}>{measure.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => (
              <tr
                key={plan.runId}
                className={plan === advice.choice ? "chosen" : undefined}
              >
                <td>
                  <strong>
                    {plan === baseline ? "Current plan" : plan.name}
                  </strong>
                  {plan === advice.choice && (
                    <small className="report-delta">Recommended</small>
                  )}
                  {!comparable.includes(plan) && (
                    <small className="report-delta">Different demand</small>
                  )}
                </td>
                {measures.map((measure, index) => {
                  const value = measure.value(plan);
                  if (value === undefined)
                    return <td key={measure.label}>None finished</td>;
                  const from = measure.value(baseline);
                  const shown = measure.show(value);
                  const change = from === undefined ? 0 : value - from;
                  const amount = measure.show(Math.abs(change));
                  return (
                    <td key={measure.label}>
                      {shown}
                      {comparable.includes(plan) && shown === best[index] && (
                        <span className="best">Best</span>
                      )}
                      {plan !== baseline && from !== undefined && (
                        <small className="report-delta">
                          {amount === measure.show(0)
                            ? "Same"
                            : (change > 0 ? "+" : "−") + amount}
                        </small>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {costed.length === plans.length && (
        <>
          <h3>Where the money goes</h3>
          <CostTable plans={costed} />
        </>
      )}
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
              <p>{describeOption(baseline, item, settings)}</p>
            </section>
          );
        })}
      </div>
      {!!advice.next.length && (
        <>
          <h3>What to test next</h3>
          <ul className="notes">
            {advice.next.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </>
      )}
      <h3>How this was worked out</h3>
      <p>
        The goal for this project is: {goals[settings.goal].toLowerCase()}
        {settings.waitLimit !== undefined &&
          ", with an average wait of at most " + settings.waitLimit + " minutes"}
        . Each plan ran for {Number((baseline.config.minutes / 60).toFixed(2))}{" "}
        simulated hours with an arrival about every {baseline.config.interval}{" "}
        minutes and the same random arrivals. The average wait counts only work
        that was started; the rest is under “Left waiting”. You can change the
        costs and the goal under Process, Staff &amp; costs.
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
