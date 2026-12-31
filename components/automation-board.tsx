"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useAction } from "@/hooks/use-action";
import { flushPendingSaves, useAutosave } from "@/hooks/use-autosave";
import {
  createAutomationAction,
  deleteAutomationAction,
  runAutomationAction,
  saveAutomationAction,
  setAutomationEnabledAction,
} from "@/lib/actions";
import type { StoredAutomation } from "@/lib/data/automations";
import type { Automation, Execution } from "@/lib/model";
import { ConfirmDialog, Empty, Field, LocalDate, Status } from "./patterns";
import { GraphEditor } from "./project-editor";
import { SaveStatus } from "./save-status";
import { Button } from "./ui/button";

export function AutomationBoard({
  projectId,
  automations,
  executions,
  canEdit,
}: {
  projectId: string;
  automations: StoredAutomation[];
  executions: Execution[];
  canEdit: boolean;
}) {
  const { busy, run } = useAction();
  const [deleting, setDeleting] = useState<StoredAutomation>();
  const pathname = usePathname();
  // The open automation lives in the address, so a refresh keeps it open.
  const selected = useSearchParams().get("open") ?? undefined;
  const setSelected = (id?: string) =>
    window.history.replaceState(
      null,
      "",
      pathname + (id ? "?open=" + encodeURIComponent(id) : ""),
    );
  const workflow = automations.find((item) => item.id === selected);
  return (
    <>
      <div className="panel-head">
        <div>
          <h2>Automations</h2>
          <p className="muted">
            Save a report or raise a notification when a run crosses a limit.
          </p>
        </div>
        {canEdit && (
          <Button
            disabled={busy}
            onClick={() =>
              void run(() => createAutomationAction(projectId), setSelected)
            }
          >
            New automation
          </Button>
        )}
      </div>
      {automations.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Starts</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {automations.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>
                    {item.trigger === "Manual"
                      ? "When you press Run now"
                      : "After each simulation"}
                  </td>
                  <td>
                    <Status>{item.enabled ? "Enabled" : "Paused"}</Status>
                  </td>
                  <td>
                    <div className="inline-actions">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-expanded={item.id === selected}
                        onClick={() =>
                          setSelected(item.id === selected ? undefined : item.id)
                        }
                      >
                        {item.id === selected
                          ? "Close"
                          : canEdit
                            ? "Edit"
                            : "View"}
                      </Button>
                      {canEdit && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={async () => {
                              if (!(await flushPendingSaves())) return;
                              await run(
                                () => runAutomationAction(item.id),
                                (result) =>
                                  result.status === "Completed"
                                    ? toast.success("Automation finished.")
                                    : toast.error(
                                        result.logs.at(-1) ??
                                          "Automation failed.",
                                      ),
                              );
                            }}
                          >
                            Run now
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() =>
                              void run(() =>
                                setAutomationEnabledAction({
                                  id: item.id,
                                  enabled: !item.enabled,
                                }),
                              )
                            }
                          >
                            {item.enabled ? "Pause" : "Enable"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            aria-label={"Delete " + item.name}
                            onClick={() => setDeleting(item)}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="No automations yet"
          text="Create one to react to results without checking each run."
        />
      )}
      {workflow && (
        <AutomationEditor
          key={workflow.id}
          workflow={workflow}
          canEdit={canEdit}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={"Delete “" + deleting.name + "”?"}
          description="Its history is deleted too. This cannot be undone."
          confirmLabel="Delete automation"
          busy={busy}
          confirm={() =>
            void run(
              () => deleteAutomationAction(deleting.id),
              () => setDeleting(undefined),
            )
          }
          close={() => setDeleting(undefined)}
        />
      )}
      {!!executions.length && (
        <section className="section-gap automation-history">
          <h2>History</h2>
          {executions.map((item) => (
            <details key={item.id}>
              <summary>
                <strong>{item.name}</strong> <Status>{item.status}</Status>{" "}
                <LocalDate value={item.created} />
              </summary>
              <ol>
                {item.logs.map((log, index) => (
                  <li key={index}>{log}</li>
                ))}
              </ol>
            </details>
          ))}
        </section>
      )}
    </>
  );
}

function AutomationEditor({
  workflow,
  canEdit,
}: {
  workflow: StoredAutomation;
  canEdit: boolean;
}) {
  const { value, change, status, error } = useAutosave(
    { name: workflow.name, trigger: workflow.trigger, graph: workflow.graph },
    workflow.version,
    (next, version) =>
      saveAutomationAction({ id: workflow.id, version, ...next }),
  );
  return (
    <section className="panel section-gap automation-editor">
      <fieldset disabled={!canEdit} className="automation-editor-fields">
        <legend className="sr-only">Automation settings</legend>
        <Field label="Name">
          <input
            value={value.name}
            maxLength={120}
            onChange={(event) => change({ ...value, name: event.target.value })}
          />
        </Field>
        <Field label="Starts">
          <select
            value={value.trigger}
            onChange={(event) =>
              change({
                ...value,
                trigger: event.target.value as Automation["trigger"],
              })
            }
          >
            <option value="Manual">When you press Run now</option>
            <option value="Simulation completed">After each simulation</option>
          </select>
        </Field>
      </fieldset>
      {canEdit && <SaveStatus status={status} error={error} />}
      <GraphEditor
        automation
        readOnly={!canEdit}
        graph={value.graph}
        onChange={(graph) => change({ ...value, graph })}
      />
    </section>
  );
}
