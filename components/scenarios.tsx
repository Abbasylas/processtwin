"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus, Play } from "lucide-react";
import { defaultConfig, uid, type Scenario } from "@/lib/model";
import { applyScenario } from "@/lib/scenario-model";
import { runInWorker } from "@/lib/run-worker";
import { useRepository, money } from "@/lib/repository";
import { Button } from "./ui/button";
import { DemoStudy } from "./demo-study";
import { TaskGuide } from "./task-guide";
import { Dialog, Empty, Field, PageTitle } from "./patterns";

export function Scenarios({ notify }: { notify: (text: string) => void }) {
  const repository = useRepository();
  const [projectId, setProjectId] = useState(() => {
    const requested =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("project")
        : null;
    return repository.projects.some((project) => project.id === requested)
      ? requested!
      : (repository.projects[0]?.id ?? "");
  });
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reportId, setReportId] = useState<string>();
  const latestReport = repository.reports.find(
    (report) =>
      report.id === reportId && report.comparison?.projectId === projectId,
  );
  const project = repository.projects.find((item) => item.id === projectId);
  const scenarios = repository.scenarios.filter(
    (item) => item.projectId === projectId,
  );
  async function compare() {
    if (!project || busy || !scenarios.length) return;
    setBusy(true);
    try {
      const baseline = await runInWorker(
        project,
        defaultConfig,
        project.name + " baseline",
      );
      const results = await Promise.all(
        scenarios.map(async (scenario) => {
          const result = await runInWorker(
            applyScenario(project, scenario),
            { ...defaultConfig, interval: scenario.interval },
            scenario.name,
          );
          return { scenario, result };
        }),
      );
      const report = repository.saveScenarioComparison(
        project,
        baseline,
        results,
      );
      setReportId(report.id);
      notify(
        "Scenario comparison completed. A comparison report was generated automatically.",
      );
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Scenario comparison failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  function update(scenario: Scenario, changes: Partial<Scenario>) {
    setReportId(undefined);
    repository.save("scenarios", { ...scenario, ...changes, runId: undefined });
  }
  return (
    <>
      <PageTitle
        title="Scenario comparison"
        description="Test alternative staffing and demand assumptions on the same process."
      >
        <Button
          variant="outline"
          disabled={!project || busy}
          onClick={() => setCreating(true)}
        >
          <Plus size={15} />
          New scenario
        </Button>
        <Button
          disabled={busy || !scenarios.length}
          onClick={() => void compare()}
        >
          <Play size={15} />
          {busy ? "Comparing…" : "Compare scenarios"}
        </Button>
      </PageTitle>
      {latestReport && (
        <section className="panel project-card comparison-ready" role="status">
          <h2>Your comparison report is ready</h2>
          <p>
            All scenarios are compared with the saved project configuration
            using arrival interval {defaultConfig.interval} minutes, seed{" "}
            {defaultConfig.seed}, and a {defaultConfig.minutes}-minute horizon.
            The report includes changed assumptions and differences in results.
          </p>
          <Link
            className="button primary"
            href={"/reports?report=" + latestReport.id}
          >
            View comparison report
          </Link>
        </section>
      )}
      {project?.demo && (
        <div className="panel project-card section-gap">
          <DemoStudy project={project} />
        </div>
      )}
      <TaskGuide
        title="How to compare operating plans"
        introduction="Scenarios let you test alternatives to the same saved process without editing the original resource capacity. Start with a current-operation baseline and a proposed change."
        steps={[
          {
            title: "Select the project you want to compare",
            text: "Choose a Process model below. Scenarios belong to that project, so switching the project changes the cards and results you see. Create and connect a project in Projects first if this list is empty.",
          },
          {
            title: "Create a baseline and an alternative",
            text: "Click New scenario, name it Current staffing, and choose Resource to change and keep its capacity equal to that resource in your project. Create a second scenario called Extra capacity. You need two scenarios to make a comparison, although a single scenario can also be run.",
          },
          {
            title: "Choose what changes between plans",
            text: "Set Arrival interval in minutes for each scenario. Smaller intervals mean more demand. Choose Resource to change on each card. Capacity changes the number of people or machines, or the starting stock for inventory; the resource name appears above the capacity field. All other resources and the process graph stay at their saved project settings.",
          },
          {
            title: "Run a fair comparison",
            text: "Click Compare scenarios to run every scenario shown for this project. Each uses a 480-minute horizon and seed 42. Wait for the completion message, then read the Comparison results table. Editing a scenario clears its displayed result until you compare again.",
          },
          {
            title: "Choose a trade-off and review the runs",
            text: "Compare completed output, average wait, utilization, and operating cost together. Extra capacity can reduce queues while increasing total busy-resource cost. Each result is saved in Simulations under the scenario name. Every successful comparison also creates a report in Reports, comparing each scenario with the saved project configuration at an arrival interval of 3 minutes. Use View comparison report after completion.",
          },
        ]}
        example={
          <p>
            Open the Support surge demo to compare 1 specialist with 2 at the
            same arrival interval. For the clinic demo, compare an extra
            receptionist with a second insurance reviewer. Click Compare
            scenarios and use the results to decide which resource change
            improves the process.
          </p>
        }
        troubleshooting="If no cards appear, click New scenario for the selected project. If Compare scenarios is disabled, create at least one scenario. Confirm Resource to change on each card before comparing. If the selected resource is Inventory, capacity changes its starting stock. A disconnected model must be fixed in Projects before comparison can run."
      />
      <div className="panel project-card">
        <Field label="Process model">
          <select
            disabled={busy}
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            {repository.projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <p>
          Each scenario runs for {defaultConfig.minutes} minutes with seed{" "}
          {defaultConfig.seed}. Each scenario changes its selected resource. A
          report is generated automatically against the current saved project
          with an arrival interval of 3 minutes.
        </p>
      </div>
      <fieldset
        disabled={busy}
        className="grid-cards section-gap scenario-fields"
      >
        {scenarios.map((scenario) => (
          <article className="panel project-card" key={scenario.id}>
            <Field label="Scenario name">
              <input
                value={scenario.name}
                onChange={(event) =>
                  update(scenario, { name: event.target.value })
                }
              />
            </Field>
            <Field label="Arrival interval (minutes)">
              <input
                type="number"
                min={0.25}
                step={0.25}
                value={scenario.interval}
                onChange={(event) =>
                  update(scenario, {
                    interval: Math.max(0.25, Number(event.target.value)),
                  })
                }
              />
            </Field>
            <Field label="Resource to change">
              <select
                value={scenario.resourceId ?? project?.resources[0]?.id ?? ""}
                onChange={(event) => {
                  const resource = project?.resources.find(
                    (item) => item.id === event.target.value,
                  );
                  update(scenario, {
                    resourceId: event.target.value,
                    capacity: resource?.capacity ?? 1,
                  });
                }}
              >
                {project?.resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={
                (project?.resources.find(
                  (resource) =>
                    resource.id ===
                    (scenario.resourceId ?? project.resources[0]?.id),
                )?.name ?? "Resource") + " capacity / stock"
              }
            >
              <input
                type="number"
                min={1}
                step={1}
                value={scenario.capacity}
                onChange={(event) =>
                  update(scenario, {
                    capacity: Math.max(
                      1,
                      Math.round(Number(event.target.value)),
                    ),
                  })
                }
              />
            </Field>
            <Button
              variant="ghost"
              onClick={() => repository.remove("scenarios", scenario.id)}
            >
              Remove scenario
            </Button>
          </article>
        ))}
      </fieldset>
      {!scenarios.length && (
        <Empty
          title="Explore a different operating plan"
          text="Create two scenarios, then compare their results."
        />
      )}
      <section className="panel section-gap">
        <div className="panel-head">
          <h2>Comparison results</h2>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Completed</th>
                <th>Average wait</th>
                <th>Utilization</th>
                <th>Operating cost</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((scenario) => {
                const run = repository.runs.find(
                  (item) => item.id === scenario.runId,
                );
                return (
                  <tr key={scenario.id}>
                    <td>{scenario.name}</td>
                    <td>{run?.completed ?? "Awaiting run"}</td>
                    <td>{run ? run.averageWait.toFixed(1) + " min" : "—"}</td>
                    <td>
                      {run ? (run.utilization * 100).toFixed(1) + "%" : "—"}
                    </td>
                    <td>{run ? money(run.cost) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {creating && (
        <Dialog title="New scenario" close={() => setCreating(false)}>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              repository.save("scenarios", {
                id: uid(),
                projectId,
                name: String(values.get("name")).trim(),
                interval: 3,
                capacity: project?.resources[0]?.capacity ?? 1,
              });
              setCreating(false);
            }}
          >
            <Field label="Scenario name">
              <input name="name" required minLength={2} maxLength={80} />
            </Field>
            <Button>Create scenario</Button>
          </form>
        </Dialog>
      )}
    </>
  );
}
