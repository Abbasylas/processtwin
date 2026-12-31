"use client";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useRepository, money, downloadRun, shortDate } from "@/lib/repository";
import { ComparisonReport } from "./comparison-report";
import { uid } from "@/lib/model";
import { Button } from "./ui/button";
import { Empty, Field, PageTitle } from "./patterns";

export function Analytics() {
  const repository = useRepository();
  const [projectId, setProjectId] = useState("all");
  const runs = repository.runs.filter(
    (run) => projectId === "all" || run.projectId === projectId,
  );
  const total = runs.reduce((sum, run) => sum + run.completed, 0);
  const cost = runs.reduce((sum, run) => sum + run.cost, 0);
  const wait =
    runs.reduce((sum, run) => sum + run.averageWait, 0) /
    Math.max(1, runs.length);
  const data = repository.projects
    .filter((project) => projectId === "all" || project.id === projectId)
    .map((project) => {
      const projectRuns = runs.filter((run) => run.projectId === project.id);
      return {
        name: project.name,
        completed: projectRuns.reduce((sum, run) => sum + run.completed, 0),
      };
    });
  return (
    <>
      <PageTitle
        title="Operational analytics"
        description="Compare process performance across your saved experiments."
      />
      <section className="panel project-card">
        <Field label="Project filter">
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="all">All projects</option>
            {repository.projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </Field>
      </section>
      <div className="metrics section-gap">
        {[
          ["Simulation runs", runs.length],
          ["Completed entities", total],
          ["Mean run wait", wait.toFixed(1) + " min"],
          ["Total operating cost", money(cost)],
        ].map(([label, value]) => (
          <article className="panel metric" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      {runs.length ? (
        <section className="panel">
          <div className="panel-head">
            <h2>Completed entities by process</h2>
          </div>
          <div className="chart-wrap" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    borderColor: "var(--line)",
                  }}
                />
                <Bar
                  dataKey="completed"
                  name="Completed entities"
                  fill="#7251e9"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : (
        <Empty
          title="No analytics yet"
          text="Run a simulation for this process to see its performance."
        />
      )}
      <section className="panel section-gap">
        <div className="panel-head">
          <h2>Bottleneck observations</h2>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Run</th>
                <th>Bottleneck</th>
                <th>Wait</th>
                <th>Cost per completion</th>
              </tr>
            </thead>
            <tbody>
              {runs.slice(0, 20).map((run) => (
                <tr key={run.id}>
                  <td>{run.name}</td>
                  <td>{run.bottleneck}</td>
                  <td>{run.averageWait.toFixed(1)} min</td>
                  <td>
                    {run.completed
                      ? money(run.cost / run.completed)
                      : "No completions"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function Reports({ notify }: { notify: (message: string) => void }) {
  const repository = useRepository();
  const [selected, setSelected] = useState(() => {
    const requested =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("report")
        : null;
    return repository.reports.some((item) => item.id === requested)
      ? requested!
      : repository.reports[0]?.id;
  });
  const report = repository.reports.find((item) => item.id === selected);
  const run = repository.runs.find((item) => item.id === report?.runId);
  return (
    <>
      <PageTitle
        title="Reports"
        description="Review and share the assumptions and results of your simulation experiments."
      />
      <form
        className="panel project-card"
        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          const source = repository.runs.find(
            (run) => run.id === values.get("run"),
          );
          if (!source) return;
          const id = uid();
          repository.save("reports", {
            id,
            runId: source.id,
            name: String(values.get("name")).trim(),
            created: new Date().toISOString(),
          });
          setSelected(id);
          notify("Report generated.");
        }}
      >
        <div className="form-row">
          <Field label="Report title">
            <input
              name="name"
              required
              maxLength={100}
              defaultValue="Operational review"
            />
          </Field>
          <Field label="Simulation result">
            <select name="run">
              {repository.runs.map((run) => (
                <option key={run.id} value={run.id}>
                  {run.name} · {shortDate(run.created)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Button disabled={!repository.runs.length}>Generate report</Button>
      </form>
      <div className="grid-cards section-gap">
        {repository.reports.map((item) => (
          <article className="panel project-card" key={item.id}>
            <h2>{item.name}</h2>
            <p>
              {shortDate(item.created)}
              {item.comparison ? " · Scenario comparison" : ""}
            </p>
            <div className="inline-actions">
              <Button variant="outline" onClick={() => setSelected(item.id)}>
                View report
              </Button>
              <Button
                variant="ghost"
                onClick={() => repository.remove("reports", item.id)}
              >
                Delete
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!repository.reports.length && (
        <Empty
          title="No saved reports"
          text="Choose a simulation and generate your first operational review."
        />
      )}
      {report?.comparison && (
        <ComparisonReport
          report={report}
          organization={repository.account.organization}
        />
      )}
      {report && !report.comparison && run && (
        <article className="panel project-card section-gap report-detail">
          <h2>{report.name}</h2>
          <p>
            {repository.account.organization} · {shortDate(report.created)}
          </p>
          <h3>Simulation assumptions</h3>
          <p>
            {run.config.minutes} minute horizon · Arrival every{" "}
            {run.config.interval} minutes · Random seed {run.config.seed}
          </p>
          <h3>Results</h3>
          <p>
            {run.completed} entities completed · {run.averageWait.toFixed(2)}{" "}
            minutes mean wait for activities that started ·{" "}
            {(run.utilization * 100).toFixed(1)}% resource utilization ·{" "}
            {money(run.cost)} operating cost
          </p>
          <p>
            Bottleneck observed at {run.bottleneck}.{" "}
            {run.frames.at(-1)?.waiting ?? 0} entities remained waiting at the
            end of the run.
          </p>
          <p>
            Results reflect the configured model and seeded variation. Validate
            assumptions against your operation before applying a decision.
          </p>
          <div className="inline-actions print-hidden">
            <Button variant="outline" onClick={() => downloadRun(run)}>
              Export CSV
            </Button>
            <Button onClick={() => window.print()}>
              Print report / save PDF
            </Button>
          </div>
        </article>
      )}
    </>
  );
}
