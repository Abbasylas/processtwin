"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  applyNodeChanges,
  type Node,
  type Edge,
  type NodeProps,
  type ReactFlowInstance,
} from "@xyflow/react";
import { connectNodes, layoutGraph } from "@/lib/graph";
import {
  labelFor,
  uid,
  type Graph,
  type NodeKind,
  type Resource,
  type Step,
} from "@/lib/model";
import { settingsOf } from "@/lib/settings";
import { useAutosave } from "@/hooks/use-autosave";
import { saveProjectAction } from "@/lib/actions";
import type { StoredProject } from "@/lib/data/projects";
import { Button } from "./ui/button";
import { CostSettings } from "./cost-settings";
import { ResourceTable } from "./resource-table";
import { SaveStatus } from "./save-status";
import { Field, NumberInput } from "./patterns";

function StepNode({ data, isConnectable }: NodeProps) {
  const label = String(data.label);
  return (
    <div className="graph-step" data-kind={String(data.kind)}>
      {data.kind !== "arrival" && data.kind !== "trigger" && (
        <Handle
          type="target"
          position={Position.Left}
          isConnectable={isConnectable}
          aria-label={"Into " + label}
        />
      )}
      <small>{labelFor[data.kind as NodeKind]}</small>
      <strong title={label}>{label}</strong>
      {!!data.detail && <span title={String(data.detail)}>{String(data.detail)}</span>}
      {data.kind !== "exit" && (
        <Handle
          type="source"
          position={Position.Right}
          isConnectable={isConnectable}
          aria-label={"Out of " + label}
        />
      )}
    </div>
  );
}

/** The line under a step's name: how long it takes and who does it. */
function stepDetail(step: Step, resources: Resource[]) {
  if (step.kind === "condition")
    return "More than " + (step.threshold ?? 10) + " min?";
  if (step.kind !== "activity") return "";
  const who = resources.find((item) => item.id === step.resourceId)?.name;
  return step.duration + " min" + (who ? ", " + who : "");
}

const nodeTypes = { step: StepNode };
// Below half size the text cannot be read, so long processes scroll instead.
const fit = { padding: 0.06, minZoom: 0.5, maxZoom: 1 };
export function GraphEditor({
  graph,
  onChange,
  automation = false,
  readOnly = false,
  resources = [],
}: {
  graph: Graph;
  onChange: (g: Graph) => void;
  automation?: boolean;
  readOnly?: boolean;
  resources?: Resource[];
}) {
  const [selected, setSelected] = useState<string>();
  const canvas = useRef<ReactFlowInstance | null>(null);
  const canvasElement = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!canvasElement.current) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        canvas.current?.fitView({
          ...fit,
        }),
      );
    });
    observer.observe(canvasElement.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      canvas.current?.fitView({ ...fit }),
    );
    return () => cancelAnimationFrame(frame);
  }, [graph.steps.length]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState("");
  function connect(source: string, target: string) {
    try {
      onChange(connectNodes(graph, source, target));
      setConnectionMessage(
        "Connected " +
          graph.steps.find((step) => step.id === source)?.label +
          " → " +
          graph.steps.find((step) => step.id === target)?.label,
      );
    } catch (error) {
      setConnectionMessage(
        error instanceof Error
          ? error.message
          : "Could not connect these nodes.",
      );
    }
  }
  // Undo must build on the graph as it is then, not as it was at deletion.
  const live = useRef({ graph, onChange });
  useEffect(() => {
    live.current = { graph, onChange };
  });
  const undo = useRef<string | number>(undefined);
  useEffect(() => () => void toast.dismiss(undo.current), []);
  function offerUndo(removed: Step[]) {
    const lost = graph.connections.filter((edge) =>
      removed.some(({ id }) => id === edge.source || id === edge.target),
    );
    toast.dismiss(undo.current);
    undo.current = toast(
      removed.length === 1
        ? "Deleted “" + removed[0].label + "”."
        : "Deleted " + removed.length + " steps.",
      {
        duration: 10_000,
        action: {
          label: "Undo",
          onClick: () => {
            const { graph, onChange } = live.current;
            // A second click on the same message must not add copies.
            const missing = removed.filter(
              ({ id }) => !graph.steps.some((item) => item.id === id),
            );
            if (!missing.length) return;
            const steps = [...graph.steps, ...missing];
            const exists = (id: string) => steps.some((item) => item.id === id);
            onChange({
              steps,
              connections: [
                ...graph.connections,
                ...lost.filter(
                  (edge) =>
                    exists(edge.source) &&
                    exists(edge.target) &&
                    !graph.connections.some((item) => item.id === edge.id),
                ),
              ],
            });
          },
        },
      },
    );
  }
  const step = graph.steps.find((s) => s.id === selected);
  const routes = graph.connections.filter((c) => c.source === selected);
  const nodes: Node[] = graph.steps.map((s) => ({
    id: s.id,
    type: "step",
    width: 175,
    height: 84,
    measured: { width: 175, height: 84 },
    selected: s.id === selected,
    position: { x: s.x, y: s.y },
    data: {
      label: s.label,
      kind: s.kind,
      detail: stepDetail(s, resources),
    },
  }));
  const edges: Edge[] = graph.connections.map((c) => ({
    ...c,
    label: automation
      ? c.branch?.toUpperCase()
      : (c.weight ?? 1) !== 1
        ? "×" + c.weight
        : undefined,
    type: "smoothstep",
    style: { stroke: "var(--faint)", strokeWidth: 1.5 },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "var(--faint)",
      width: 18,
      height: 18,
    },
    interactionWidth: 28,
    labelStyle: { fill: "var(--text)", fontSize: 11, fontWeight: 700 },
    labelBgStyle: { fill: "var(--surface)", fillOpacity: 1 },
  }));
  const kinds: NodeKind[] = automation
    ? [
        "trigger",
        "simulation",
        "condition",
        "scenario",
        "optimize",
        "notification",
        "report",
      ]
    : ["arrival", "queue", "activity", "decision", "exit"];
  return (
    <>
      {!readOnly && (<>
      <div className="panel-head">
        <div className="inline-actions">
          <select
            className="input"
            aria-label="Add a step"
            defaultValue=""
            onChange={(e) => {
              const kind = e.target.value as NodeKind;
              onChange({
                ...graph,
                steps: [
                  ...graph.steps,
                  {
                    id: uid(),
                    kind,
                    label: labelFor[kind],
                    x: (graph.steps.length % 4) * 240,
                    y: 250 + Math.floor(graph.steps.length / 4) * 140,
                    duration: 5,
                  },
                ],
              });
              e.target.value = "";
            }}
          >
            <option value="" disabled>
              Add a step…
            </option>
            {kinds.map((k) => (
              <option value={k} key={k}>
                {labelFor[k]}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            onClick={() => onChange(layoutGraph(graph))}
          >
            Tidy up
          </Button>
        </div>
        <Button
          type="button"
          variant="ghost"
          aria-expanded={connecting}
          onClick={() => setConnecting(!connecting)}
        >
          Connect steps by name
        </Button>
      </div>
      {connecting && (
      <form
        className="connection-builder"
        onSubmit={(event) => {
          event.preventDefault();
          connect(from, to);
        }}
      >
        <Field label="From">
          <select
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            required
          >
            <option value="">Choose a step…</option>
            {graph.steps
              .filter((step) => step.kind !== "exit")
              .map((step) => (
                <option value={step.id} key={step.id}>
                  {step.label}
                </option>
              ))}
          </select>
        </Field>
        <span className="connection-arrow" aria-hidden="true">
          →
        </span>
        <Field label="To">
          <select
            value={to}
            onChange={(event) => setTo(event.target.value)}
            required
          >
            <option value="">Choose a step…</option>
            {graph.steps
              .filter(
                (step) => step.kind !== "arrival" && step.kind !== "trigger",
              )
              .map((step) => (
                <option value={step.id} key={step.id}>
                  {step.label}
                </option>
              ))}
          </select>
        </Field>
        <Button type="submit">Connect</Button>
      </form>
      )}
      <p role="status" className="connection-feedback">
        {connectionMessage}
      </p>
      </>)}
      <div className="graph-shell">
        <div className="graph-canvas" ref={canvasElement}>
          <ReactFlow
            onInit={(instance) => {
              canvas.current = instance;
            }}
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ ...fit }}
            minZoom={0.2}
            nodesDraggable={!readOnly}
            nodesConnectable={!readOnly}
            deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
            connectOnClick={!readOnly}
            connectionRadius={35}
            connectionLineStyle={{ stroke: "var(--brand)", strokeWidth: 1.5 }}
            isValidConnection={(connection) => {
              const source = graph.steps.find(
                (step) => step.id === connection.source,
              );
              const target = graph.steps.find(
                (step) => step.id === connection.target,
              );
              return (
                !!source &&
                !!target &&
                source.id !== target.id &&
                source.kind !== "exit" &&
                target.kind !== "arrival" &&
                target.kind !== "trigger" &&
                !graph.connections.some(
                  (edge) =>
                    edge.source === source.id && edge.target === target.id,
                )
              );
            }}
            onConnectEnd={(_, connection) =>
              setConnectionMessage(
                connection.isValid
                  ? ""
                  : "Not connected. Drag from the right edge of one step to the left edge of another.",
              )
            }
            onNodeClick={(_, n) => setSelected(n.id)}
            onPaneClick={() => setSelected(undefined)}
            onNodesChange={(changes) => {
              const edits = changes.filter(
                (change) =>
                  change.type === "position" || change.type === "remove",
              );
              if (!edits.length) return;
              const next = applyNodeChanges(edits, nodes);
              const removed = graph.steps.filter(
                (item) => !next.some((node) => node.id === item.id),
              );
              if (removed.length) offerUndo(removed);
              onChange({
                ...graph,
                steps: next.map((n) => ({
                  ...graph.steps.find((s) => s.id === n.id)!,
                  x: n.position.x,
                  y: n.position.y,
                })),
                connections: graph.connections.filter(
                  (c) =>
                    next.some((n) => n.id === c.source) &&
                    next.some((n) => n.id === c.target),
                ),
              });
            }}
            onEdgesChange={(changes) => {
              const removed = new Set(
                changes.flatMap((change) =>
                  change.type === "remove" ? [change.id] : [],
                ),
              );
              if (removed.size)
                onChange({
                  ...graph,
                  connections: graph.connections.filter(
                    (connection) => !removed.has(connection.id),
                  ),
                });
            }}
            onConnect={(connection) =>
              connect(connection.source, connection.target)
            }
          >
            <Background />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <aside className="graph-inspector">
          {step ? (
            <fieldset className="form" disabled={readOnly}>
              <legend>{labelFor[step.kind]}</legend>
              <Field label="Name">
                <input
                  value={step.label}
                  onChange={(e) =>
                    onChange({
                      ...graph,
                      steps: graph.steps.map((s) =>
                        s.id === step.id ? { ...s, label: e.target.value } : s,
                      ),
                    })
                  }
                />
              </Field>
              {(step.kind === "activity" ||
                step.kind === "queue" ||
                step.kind === "condition") && (
              <Field
                label={
                  step.kind === "condition"
                    ? "Average wait limit, in minutes"
                    : "Minutes per item"
                }
              >
                <NumberInput
                  key={step.id}
                  max={10080}
                  step="any"
                  value={
                    step.kind === "condition"
                      ? (step.threshold ?? 10)
                      : step.duration
                  }
                  onValue={(minutes) =>
                    onChange({
                      ...graph,
                      steps: graph.steps.map((s) =>
                        s.id === step.id
                          ? {
                              ...s,
                              [step.kind === "condition"
                                ? "threshold"
                                : "duration"]: minutes,
                            }
                          : s,
                      ),
                    })
                  }
                />
              </Field>
              )}
              {(step.kind === "activity" || step.kind === "queue") && (
                <>
              <Field label="Who or what does it">
                <select
                  value={step.resourceId ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...graph,
                      steps: graph.steps.map((s) =>
                        s.id === step.id
                          ? { ...s, resourceId: e.target.value || undefined }
                          : s,
                      ),
                    })
                  }
                >
                  <option value="">No limit</option>
                  {resources
                    .filter((r) => r.kind !== "Inventory")
                    .map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </Field>
              
                  <Field label="Stock it uses">
                    <select
                      value={step.inventoryId ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...graph,
                          steps: graph.steps.map((s) =>
                            s.id === step.id
                              ? {
                                  ...s,
                                  inventoryId: e.target.value || undefined,
                                }
                              : s,
                          ),
                        })
                      }
                    >
                      <option value="">None</option>
                      {resources
                        .filter((r) => r.kind === "Inventory")
                        .map((r) => (
                          <option value={r.id} key={r.id}>
                            {r.name}
                          </option>
                        ))}
                    </select>
                  </Field>
                  {step.inventoryId && (
                    <Field label="Units per item">
                      <NumberInput
                        min={1}
                        step={1}
                        value={step.units ?? 1}
                        onValue={(units) =>
                          onChange({
                            ...graph,
                            steps: graph.steps.map((s) =>
                              s.id === step.id
                                ? {
                                    ...s,
                                    units,
                                  }
                                : s,
                            ),
                          })
                        }
                      />
                    </Field>
                  )}
                </>
              )}
              {routes.length > 1 &&
                routes.map((c) => (
                  <Field
                    key={c.id}
                    label={
                      (automation ? "Route to " : "Share going to ") +
                      graph.steps.find((s) => s.id === c.target)?.label
                    }
                  >
                    {!automation ? (
                      <NumberInput
                        step="any"
                        value={c.weight ?? 1}
                        onValue={(weight) =>
                          onChange({
                            ...graph,
                            connections: graph.connections.map((edge) =>
                              edge.id === c.id
                                ? {
                                    ...edge,
                                    weight,
                                  }
                                : edge,
                            ),
                          })
                        }
                      />
                    ) : (
                      <select
                        value={c.branch ?? ""}
                        onChange={(e) =>
                          onChange({
                            ...graph,
                            connections: graph.connections.map((edge) =>
                              edge.id === c.id
                                ? {
                                    ...edge,
                                    branch: e.target.value as "yes" | "no",
                                  }
                                : edge,
                            ),
                          })
                        }
                      >
                        <option value="">Always</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    )}
                  </Field>
                ))}
              <Button
                variant="outline"
                onClick={() => {
                  offerUndo([step]);
                  onChange({
                    steps: graph.steps.filter((s) => s.id !== step.id),
                    connections: graph.connections.filter(
                      (c) => c.source !== step.id && c.target !== step.id,
                    ),
                  });
                  setSelected(undefined);
                }}
              >
                Delete step
              </Button>
            </fieldset>
          ) : (
            <p className="muted">
              {readOnly
                ? "Select a step to see its details."
                : "Select a step to change it. Drag from its right edge to connect it to the next one. To remove a line, select it and press Delete."}
            </p>
          )}
        </aside>
      </div>
      <details className="connection-list">
        <summary>All connections ({graph.connections.length})</summary>
        <ul>
          {graph.connections.map((edge) => (
            <li key={edge.id}>
              <span>
                {graph.steps.find((step) => step.id === edge.source)?.label}{" "}
                <strong aria-label="to">→</strong>{" "}
                {graph.steps.find((step) => step.id === edge.target)?.label}
                {edge.branch ? " (" + edge.branch + ")" : ""}
              </span>
              <Button
                disabled={readOnly}
                variant="ghost"
                size="sm"
                aria-label={
                  "Remove connection from " +
                  graph.steps.find((step) => step.id === edge.source)?.label +
                  " to " +
                  graph.steps.find((step) => step.id === edge.target)?.label
                }
                onClick={() =>
                  onChange({
                    ...graph,
                    connections: graph.connections.filter(
                      (item) => item.id !== edge.id,
                    ),
                  })
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
export function ProjectEditor({
  project: initial,
  canEdit,
}: {
  project: StoredProject;
  canEdit: boolean;
}) {
  const pathname = usePathname();
  // The view lives in the address, so a refresh or a shared link keeps it.
  const view = useSearchParams().get("view");
  const tab = view === "resources" || view === "details" ? view : "map";
  const {
    value: project,
    change: update,
    status,
    error,
  } = useAutosave(
    {
      name: initial.name,
      description: initial.description,
      graph: initial.graph,
      resources: initial.resources,
      settings: settingsOf(initial),
    },
    initial.version,
    (next, version) => saveProjectAction({ id: initial.id, version, ...next }),
  );
  return (
    <>
      <div className="view-bar">
        <div className="view-switch" role="group" aria-label="Show">
          {(["map", "resources", "details"] as const).map((name) => (
            <button
              aria-pressed={tab === name}
              key={name}
              onClick={() =>
                window.history.replaceState(
                  null,
                  "",
                  pathname + (name === "map" ? "" : "?view=" + name),
                )
              }
            >
              {{ map: "Map", resources: "Staff & costs", details: "Details" }[name]}
            </button>
          ))}
        </div>
        {canEdit && <SaveStatus status={status} error={error} />}
      </div>
      {tab === "map" && (
        <section className="editor" aria-label="Process map">
          <GraphEditor
            readOnly={!canEdit}
            resources={project.resources}
            graph={project.graph}
            onChange={(graph) => update({ ...project, graph })}
          />
        </section>
      )}
      {tab === "resources" && (
        <>
        <ResourceTable
          currency={project.settings.currency}
          resources={project.resources}
          readOnly={!canEdit}
          change={(resources) => {
            const usable = (id: string | undefined, stock: boolean) =>
              resources.some(
                (item) =>
                  item.id === id && (item.kind === "Inventory") === stock,
              )
                ? id
                : undefined;
            update({
              ...project,
              resources,
              // Drop links to resources that were removed or changed type.
              graph: {
                ...project.graph,
                steps: project.graph.steps.map((step) => ({
                  ...step,
                  resourceId: usable(step.resourceId, false),
                  inventoryId: usable(step.inventoryId, true),
                })),
              },
            });
          }}
        />
        <CostSettings
          settings={project.settings}
          resources={project.resources}
          readOnly={!canEdit}
          change={(settings) => update({ ...project, settings })}
        />
        </>
      )}
      {tab === "details" && (
        <fieldset disabled={!canEdit} className="form narrow">
          <legend className="sr-only">Project details</legend>
          <Field label="Name">
            <input
              value={project.name}
              maxLength={120}
              onChange={(event) =>
                update({ ...project, name: event.target.value })
              }
            />
          </Field>
          <Field label="Description">
            <textarea
              value={project.description}
              maxLength={500}
              onChange={(event) =>
                update({ ...project, description: event.target.value })
              }
            />
          </Field>
        </fieldset>
      )}
    </>
  );
}
