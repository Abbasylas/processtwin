"use client";
import Link from "next/link";
import { CostExplainer } from "./cost-explainer";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { useAction } from "@/hooks/use-action";
import { flushPendingSaves, useAutosave } from "@/hooks/use-autosave";
import {
  compareScenariosAction,
  createScenarioAction,
  deleteScenarioAction,
  saveScenarioAction,
} from "@/lib/actions";
import type { RunSummary } from "@/lib/data/runs";
import { money } from "@/lib/format";
import type { Resource, Scenario, Settings } from "@/lib/model";
import { ConfirmDialog, Dialog, Empty, Field, NumberInput } from "./patterns";
import { SaveStatus } from "./save-status";
import { Button } from "./ui/button";

export function ScenarioBoard({
  project,
  scenarios,
  runs,
  answer,
  canEdit,
}: {
  project: {
    id: string;
    resources: Resource[];
    settings: Settings;
    question?: string;
  };
  scenarios: Scenario[];
  runs: RunSummary[];
  /** The latest comparison, while it still matches these options. */
  answer?: { title: string; text: string; reportId: string; outdated: boolean };
  canEdit: boolean;
}) {
  const router = useRouter();
  const { busy, run } = useAction();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Scenario>();
  async function compare() {
    if (!(await flushPendingSaves())) {
      toast.error("Fix the scenario that could not be saved, then compare.");
      return;
    }
    await run(
      () => compareScenariosAction(project.id),
      (id) => router.push("/projects/" + project.id + "/reports/" + id),
    );
  }
  return (
    <>
      <div className="panel-head">
        <div>
          <h2>{project.question ?? "What could you change?"}</h2>
          <p className="muted">
            Every option runs for {Number((project.settings.minutes / 60).toFixed(2))}{" "}
            hours with the same random arrivals, so the differences come from
            your changes.
          </p>
        </div>
        {canEdit && (
          <div className="inline-actions">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setCreating(true)}
            >
              <Plus size={15} />
              Add option
            </Button>
            <Button
              disabled={busy || !scenarios.length}
              onClick={() => void compare()}
            >
              <Play size={15} />
              {busy ? "Working…" : "Compare options"}
            </Button>
          </div>
        )}
      </div>
      {answer && (
        <div className="answer-block">
          <h3 className="answer">{answer.title}</h3>
          <p>{answer.text}</p>
          <p className="muted">
            {answer.outdated &&
              "This is out of date. Press Compare options for current figures. "}
            <Link href={"/projects/" + project.id + "/reports/" + answer.reportId}>
              Read the full report
            </Link>
          </p>
        </div>
      )}
      <fieldset disabled={!canEdit} className="grid-cards scenario-fields">
        <legend className="sr-only">Options</legend>
        {scenarios.map((scenario) => (
          <ScenarioCard
            key={scenario.id}
            scenario={scenario}
            resources={project.resources}
            remove={
              canEdit
                ? () => setDeleting(scenario)
                : undefined
            }
          />
        ))}
      </fieldset>
      {scenarios.length ? (
        <div className="table-scroll section-gap">
          <table>
            <caption className="sr-only">Latest result of each option</caption>
            <thead>
              <tr>
                <th>Option</th>
                <th>Finished</th>
                <th>Average wait</th>
                <th>Time in use</th>
                <th>Cost per shift</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((scenario) => {
                const result = runs.find((item) => item.id === scenario.runId);
                return (
                  <tr key={scenario.id}>
                    <td>{scenario.name}</td>
                    {result ? (
                      <>
                        <td>{result.completed}</td>
                        <td>{result.averageWait.toFixed(1)} min</td>
                        <td>{(result.utilization * 100).toFixed(1)}%</td>
                        <td>{money(result.cost, project.settings.currency)}</td>
                      </>
                    ) : (
                      <td colSpan={4} className="muted">
                        Not compared since the last change
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <CostExplainer />
        </div>
      ) : (
        <Empty
          title="No options yet"
          text="Add one, such as an extra person on the busiest step, then compare it with today."
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={"Remove “" + deleting.name + "”?"}
          description="Earlier runs and reports are kept. This cannot be undone."
          confirmLabel="Remove option"
          busy={busy}
          confirm={() =>
            void run(
              () => deleteScenarioAction(deleting.id),
              () => setDeleting(undefined),
            )
          }
          close={() => setDeleting(undefined)}
        />
      )}
      {creating && (
        <Dialog title="Add an option" close={() => setCreating(false)}>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              void run(
                () =>
                  createScenarioAction({
                    projectId: project.id,
                    name: String(values.get("name")),
                  }),
                () => setCreating(false),
              );
            }}
          >
            <Field label="Name">
              <input
                name="name"
                autoComplete="off"
                required
                minLength={2}
                maxLength={120}
                placeholder="Two people on the desk…"
              />
            </Field>
            <Button disabled={busy}>Add option</Button>
          </form>
        </Dialog>
      )}
    </>
  );
}

function ScenarioCard({
  scenario,
  resources,
  remove,
}: {
  scenario: Scenario;
  resources: Resource[];
  remove?: () => void;
}) {
  const { value, change, status, error } = useAutosave(
    {
      name: scenario.name,
      interval: scenario.interval,
      capacity: scenario.capacity,
      resourceId: scenario.resourceId ?? resources[0]?.id,
    },
    0,
    async (next) => {
      const result = await saveScenarioAction({ id: scenario.id, ...next });
      return result.ok ? { ok: true, data: 0 } : result;
    },
  );
  const resource = resources.find((item) => item.id === value.resourceId);
  return (
    <article className="option">
      <Field label="Name">
        <input
          value={value.name}
          maxLength={120}
          onChange={(event) => change({ ...value, name: event.target.value })}
        />
      </Field>
      <Field label="Change">
        <select
          value={value.resourceId ?? ""}
          onChange={(event) =>
            change({
              ...value,
              resourceId: event.target.value,
              capacity:
                resources.find((item) => item.id === event.target.value)
                  ?.capacity ?? 1,
            })
          }
        >
          {resources.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label={
          (resource?.kind === "Inventory" ? "Starting stock" : "How many") +
          (resource ? " (now " + resource.capacity + ")" : "")
        }
      >
        <NumberInput
          min={resource?.kind === "Inventory" ? 0 : 1}
          max={1_000_000}
          step={1}
          value={value.capacity}
          onValue={(capacity) => change({ ...value, capacity })}
        />
      </Field>
      <Field label="Minutes between arrivals">
        <NumberInput
          min={0.25}
          max={10080}
          step="any"
          value={value.interval}
          onValue={(interval) => change({ ...value, interval })}
        />
      </Field>
      {remove && (
        <div className="card-footer">
          <SaveStatus status={status} error={error} />
          <Button variant="ghost" size="sm" onClick={remove}>
            Remove
          </Button>
        </div>
      )}
    </article>
  );
}
