"use client";
import { downloadRun, money } from "@/lib/format";
import { nextTests } from "@/lib/advice";
import { finance } from "@/lib/economics";
import { defaultSettings } from "@/lib/settings";
import type { Report, Run } from "@/lib/model";
import { describeRun } from "@/lib/verdict";
import { CostTable } from "./cost-table";
import { LocalDate } from "./patterns";
import { Button } from "./ui/button";

export function RunReport({
  report,
  run,
  organization,
}: {
  report: Report;
  run: Run;
  organization: string;
}) {
  const settings = run.breakdown?.settings ?? defaultSettings;
  const outcome = {
    ...run,
    runId: run.id,
    name: "This run",
    waiting: run.frames.at(-1)?.waiting ?? 0,
    resources: [],
  };
  const { each } = finance(outcome, settings);
  const tips = nextTests(outcome);
  return (
    <article className="report-detail">
      <h2>{report.name}</h2>
      <p className="muted">
        {organization}, <LocalDate value={report.created} />
      </p>
      <p className="answer">{describeRun(run)}</p>
      <h3>What was tested</h3>
      <p>
        {run.config.minutes} minutes with one arrival every{" "}
        {run.config.interval} minutes, using random seed {run.config.seed}.
      </p>
      <h3>What happened</h3>
      <p>
        The shift cost {money(run.cost, settings.currency)}
        {each !== undefined &&
          ", or " + money(each, settings.currency) + " for each finished one"}
        . The average wait was {run.averageWait.toFixed(1)} minutes.
      </p>
      {run.breakdown ? (
        <>
          <h3>Where the money goes</h3>
          <CostTable plans={[{ ...outcome, breakdown: run.breakdown }]} />
        </>
      ) : (
        <p>
          This run was made before staff were costed for their whole shift, so
          its cost is too low. Run it again for current figures.
        </p>
      )}
      {!!tips.length && (
        <>
          <h3>What to test next</h3>
          <ul className="notes">
            {tips.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </>
      )}
      <p className="muted">
        These results describe the model, not a guarantee. Check the inputs
        against your real process before acting on them.
      </p>
      <div className="inline-actions print-hidden">
        <Button variant="outline" onClick={() => downloadRun(run)}>
          Export CSV
        </Button>
        <Button onClick={() => window.print()}>Print or save as PDF</Button>
      </div>
    </article>
  );
}
