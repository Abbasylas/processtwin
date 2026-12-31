"use client";
import { Analytics, Reports } from "./analytics";
import { Team } from "./team";
import { Scenarios } from "./scenarios";
import { RunResults } from "./run-results";
import { ChevronDown } from "lucide-react";
import { layoutGraph } from "@/lib/graph";
import { useState } from "react";
import { useRepository, shortDate } from "@/lib/repository";
import { automationTemplate, uid } from "@/lib/model";
import { runAutomation } from "@/lib/operations";
import type { View } from "@/lib/navigation";
import { Button } from "./ui/button";
import { Field, PageTitle, Status } from "./patterns";
import { TaskGuide } from "./task-guide";
import { GraphEditor } from "./project-editor";
export function DataViews({
  view,
  notify,
  startRun,
}: {
  view: View;
  notify: (s: string) => void;
  startRun: () => void;
}) {
  const r = useRepository();
  const [selected, setSelected] = useState<string>();
  const [busy, setBusy] = useState(false);
  const flow = r.automations.find((x) => x.id === selected);
  async function execute(id: string) {
    const workflow = r.automations.find((item) => item.id === id);
    if (!workflow) return;
    setBusy(true);
    try {
      const result = await runAutomation(
        workflow,
        r.runs.find((run) => run.projectId === workflow.projectId),
      );
      notify(result.status);
    } catch (error) {
      notify(String(error));
    } finally {
      setBusy(false);
    }
  }
  if (view === "simulations")
    return <RunResults startRun={startRun} notify={notify} />;
  if (view === "automations")
    return (
      <>
        <PageTitle
          title="Automations"
          description="Connect simulations, conditions, and operational decisions."
        >
          <Button
            disabled={!r.projects.length}
            onClick={() => {
              if (!r.projects.length) return;
              const id = uid();
              r.save("automations", {
                id,
                name: "New automation",
                projectId: r.projects[0].id,
                enabled: false,
                trigger: "Manual",
                graph: layoutGraph(automationTemplate("Manual")),
                layoutVersion: 1,
              });
              setSelected(id);
            }}
          >
            Create automation
          </Button>
        </PageTitle>
        <TaskGuide
          title="How to build and run an automation"
          introduction="An automation follows a connected set of nodes to run a simulation and respond to its results. Start with the connected example created by Create automation, then customize one step at a time."
          steps={[
            {
              title: "Choose a project and a trigger",
              text: "Click Create automation, then choose Edit on its card whenever you want to reopen it. Enter a descriptive name and choose a project that already runs successfully in Simulations. Manual starts when you click Run now. Simulation completed starts automatically after you run that project from the Run simulation dialog, while this automation is Enabled.",
            },
            {
              title: "Connect nodes in execution order",
              text: "Purple OUT ports send work and green IN ports receive it. Drag OUT to IN, or click OUT and then IN. You can also choose From node and To node above the canvas and click Add connection. The arrow shows which node runs next. Use the Connections list below the canvas to check and remove routes. New nodes are brought into view automatically.",
            },
            {
              title: "Add the actions you want to execute",
              text: "Use Add node to add Run simulation, Create scenario, Test capacity, Generate report, or Notify workspace. The flow must contain exactly one Trigger node. For a manual workflow, connect Trigger → Run simulation before any condition that reads simulation results. A Simulation completed trigger can use the result of the project run that started it.",
            },
            {
              title: "Configure a condition and both branches",
              text: "Select the condition node and enter Wait threshold in minutes in Node properties. The condition checks whether the simulation average wait is strictly greater than that threshold. Connect it to two action nodes. The first new outgoing connection is labeled YES and the second NO. In the inspector, use each Route to field to confirm or change these labels. Both Yes and No routes are required.",
            },
            {
              title: "Run the connected example",
              text: "Create automation already supplies Trigger → Run simulation → Wait threshold, with YES leading to Notify workspace and NO leading to Generate report. Choose a connected warehouse project, leave Trigger set to Manual, and set the threshold to 10. Click Run now on its card and wait for Completed. It can be tested manually while Paused. Expand its newest Execution history entry to see the chosen branch and actions.",
            },
            {
              title: "Check outputs and enable automatic execution",
              text: "If wait exceeds 10 minutes, open the bell in the header to see the local notification. Otherwise, open Reports to see the generated report. The simulation is saved under the automation name in Simulations. To monitor future project runs, change the trigger to Simulation completed and click Enable on the card. Edits save automatically in this browser.",
            },
          ]}
          example={
            <p>
              For your first test, keep the generated connections, select
              Support surge or another working demo, choose Manual, and click
              Run now. A wait above 10 minutes produces a notification; a wait
              of 10 minutes or less generates a report. To reuse a completed
              result when switching to the Simulation completed trigger, remove
              the Run simulation node and connect Trigger directly to the
              condition.
            </p>
          }
          troubleshooting="If execution fails, expand the failed history entry for its error. Check that the project can run on its own, all routes have valid endpoints, the workflow contains one trigger, and each condition has both Yes and No destinations. A condition needs a simulation result from an earlier Run simulation node or a completed project run. Cycles stop execution with an error. Notifications stay in this workspace; email and scheduled execution require the future backend."
        />
        {flow && (
          <section className="panel section-gap automation-editor">
            <div className="automation-editor-fields">
              <Field label="Automation name">
                <input
                  className="input"
                  aria-label="Automation name"
                  value={flow.name}
                  onChange={(e) =>
                    r.save("automations", { ...flow, name: e.target.value })
                  }
                />
              </Field>
              <Field label="Project">
                <select
                  value={flow.projectId}
                  onChange={(e) =>
                    r.save("automations", {
                      ...flow,
                      projectId: e.target.value,
                    })
                  }
                >
                  {r.projects.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Trigger">
                <select
                  value={flow.trigger}
                  onChange={(e) =>
                    r.save("automations", {
                      ...flow,
                      trigger: e.target.value as
                        "Manual" | "Simulation completed",
                    })
                  }
                >
                  <option>Manual</option>
                  <option>Simulation completed</option>
                </select>
              </Field>
            </div>
            <GraphEditor
              automation
              graph={flow.graph}
              onChange={(graph) => r.save("automations", { ...flow, graph })}
            />
          </section>
        )}
        <div className="grid-cards section-gap automation-cards">
          {r.automations.map((a) => (
            <article className="panel project-card automation-card" key={a.id}>
              <h2>{a.name}</h2>
              <p>
                {a.trigger} ·{" "}
                {r.projects.find((p) => p.id === a.projectId)?.name}
              </p>
              <Status>{a.enabled ? "Enabled" : "Paused"}</Status>
              <div className="automation-card-actions">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (!a.layoutVersion)
                      r.save("automations", {
                        ...a,
                        graph: layoutGraph(a.graph),
                        layoutVersion: 1,
                      });
                    setSelected(a.id);
                  }}
                >
                  Edit
                </Button>
                <Button disabled={busy} onClick={() => void execute(a.id)}>
                  Run now
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => r.remove("automations", a.id)}
                >
                  Delete
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    r.save("automations", { ...a, enabled: !a.enabled })
                  }
                >
                  {a.enabled ? "Pause" : "Enable"}
                </Button>
              </div>
            </article>
          ))}
        </div>
        <section className="panel section-gap automation-history">
          <div className="panel-head">
            <h2>Execution history</h2>
          </div>
          {r.executions.map((e) => (
            <details className="panel-body" key={e.id}>
              <summary>
                <strong>{e.name}</strong>
                <Status>{e.status}</Status>
                <time dateTime={e.created}>{shortDate(e.created)}</time>
                <ChevronDown size={15} />
              </summary>
              {e.logs.map((log, i) => (
                <p key={i}>{log}</p>
              ))}
            </details>
          ))}
        </section>
      </>
    );
  if (view === "scenarios") return <Scenarios notify={notify} />;
  if (view === "reports") return <Reports notify={notify} />;
  if (view === "analytics") return <Analytics />;
  if (view === "team") return <Team notify={notify} />;
  if (view === "settings")
    return (
      <>
        <PageTitle
          title="Account settings"
          description="Your profile, organization, and demonstration subscription."
        />
        <form
          className="panel project-card"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            r.saveAccount({
              name: String(f.get("name")),
              email: String(f.get("email")),
              organization: String(f.get("organization")),
            });
            notify("Account settings saved.");
          }}
        >
          {(["name", "email", "organization"] as const).map((key) => (
            <Field key={key} label={key}>
              <input
                required
                name={key}
                type={key === "email" ? "email" : "text"}
                defaultValue={r.account[key]}
              />
            </Field>
          ))}
          <Button>Save settings</Button>
        </form>
        <section className="panel project-card section-gap">
          <h2>{r.account.plan} plan</h2>
          <p>
            All demo features are available locally. Billing and secure account
            management require backend integration.
          </p>
          <div className="inline-actions">
            <Button
              variant="outline"
              onClick={() => {
                r.saveAccount({
                  plan: r.account.plan === "Free" ? "Team preview" : "Free",
                });
                notify(
                  "Demo plan updated. Billing requires backend integration.",
                );
              }}
            >
              {r.account.plan === "Free"
                ? "Preview team plan"
                : "Return to free plan"}
            </Button>
            <LinkButton />
          </div>
          <p>
            {r.projects.length} projects · {r.runs.length} simulation runs ·{" "}
            {r.members.length} members
          </p>
        </section>
      </>
    );
  return (
    <>
      <PageTitle
        title="Documentation"
        description="Build a model and turn operational questions into experiments."
      />
      <div className="docs-body">
        {[
          [
            "Create a digital twin",
            "Start with an industry template. Add arrivals, queues, activities, decisions, and exits. Drag between node handles to connect the process.",
          ],
          [
            "Resources and costs",
            "Set resource capacity and hourly cost in the Resources tab. Activities in templates use their assigned teams and workstations.",
          ],
          [
            "Run a simulation",
            "Choose a duration and arrival interval. The seeded event simulation calculates resource contention, waiting time, completed entities, and busy resource costs in a Web Worker.",
          ],
          [
            "Compare scenarios",
            "Run both staffing scenarios using the same seed to compare throughput, wait time, and operating cost.",
          ],
          [
            "Automate a decision",
            "Use a trigger, simulation, and wait threshold. Label outgoing condition routes Yes or No, then attach notifications, scenarios, or reports.",
          ],
          [
            "Inventory and routing",
            "Create an Inventory resource, set initial stock and unit cost, then assign it to an activity with units consumed per entity. Stock remains finite during each run. Route weights determine relative routing probabilities, and zero disables a route.",
          ],
          [
            "Analytics and reports",
            "Use Analytics to compare completed entities, wait times, bottlenecks, and cost per completion across saved runs. Generate a report from any run and print it or save it as PDF through the browser print dialog.",
          ],
          [
            "Demo data and backend integration",
            "Projects, runs, and settings persist in IndexedDB through a typed Zustand repository, with a localStorage fallback. Demo identity provides no production security. Email, shared team access, scheduled execution, and payment processing require backend services.",
          ],
        ].map(([title, text]) => (
          <article className="panel" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </>
  );
}
function LinkButton() {
  return (
    <a className="button outline" href="/welcome">
      View public website
    </a>
  );
}
