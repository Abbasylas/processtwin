"use client";
import { downloadRun, money } from "@/lib/format";
import type { Report, Run } from "@/lib/model";
import { describeRun } from "@/lib/verdict";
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
        The run cost {money(run.cost)}. The average wait was {run.averageWait.toFixed(1)} minutes, and people and
        equipment were busy {(run.utilization * 100).toFixed(1)}% of the time.
      </p>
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
