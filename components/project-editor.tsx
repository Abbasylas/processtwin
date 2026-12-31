"use client";
import { useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type NodeProps,
  type ReactFlowInstance,
} from "@xyflow/react";
import { connectNodes, layoutGraph } from "@/lib/graph";
import { ArrowLeft, Plus } from "lucide-react";
import {
  labelFor,
  uid,
  type Graph,
  type NodeKind,
  type Project,
  type Resource,
} from "@/lib/model";
import { useRepository } from "@/lib/repository";
import { Button } from "./ui/button";
import { TaskGuide } from "./task-guide";
import { Field, PageTitle } from "./patterns";
function StepNode({ data, isConnectable }: NodeProps) {
  const startsFlow = data.kind === "arrival" || data.kind === "trigger";
  const endsFlow = data.kind === "exit";
  return (
    <div
      className={
        "graph-step" +
        (startsFlow ? " endpoint-start" : endsFlow ? " endpoint-end" : "")
      }
    >
      {!startsFlow && (
        <>
          <Handle
            type="target"
            position={Position.Left}
            isConnectable={isConnectable}
            aria-label={"Input for " + String(data.label)}
            title={
              endsFlow
                ? "EXIT IN — connect the previous activity here"
                : "IN — finish a connection here"
            }
          />
          <span className="port-label port-in">IN</span>
        </>
      )}
      <small>
        {startsFlow
          ? data.kind === "trigger"
            ? "Trigger · Start"
            : "Arrival · Start"
          : endsFlow
            ? "Exit · Finish"
            : String(data.kind)}
      </small>
      <strong title={String(data.label)}>{String(data.label)}</strong>
      {!endsFlow && (
        <>
          <span className="port-label port-out">OUT</span>
          <Handle
            type="source"
            position={Position.Right}
            isConnectable={isConnectable}
            aria-label={"Output for " + String(data.label)}
            title={
              startsFlow
                ? "START OUT — connect this to the next activity"
                : "OUT — drag or click to start a connection"
            }
          />
        </>
      )}
      {startsFlow && <span className="endpoint-caption">Start here →</span>}
      {endsFlow && <span className="endpoint-caption">→ Finish here</span>}
    </div>
  );
}

const nodeTypes = { step: StepNode };
export function GraphEditor({
  graph,
  onChange,
  automation = false,
  resources = [],
}: {
  graph: Graph;
  onChange: (g: Graph) => void;
  automation?: boolean;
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
          padding: 0.2,
          maxZoom: automation ? 1 : 1.4,
        }),
      );
    });
    observer.observe(canvasElement.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [automation]);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      canvas.current?.fitView({ padding: 0.2, maxZoom: automation ? 1 : 1.4 }),
    );
    return () => cancelAnimationFrame(frame);
  }, [graph.steps.length, automation]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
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
  const step = graph.steps.find((s) => s.id === selected);
  const nodes: Node[] = graph.steps.map((s) => ({
    id: s.id,
    type: "step",
    width: 175,
    height: 84,
    measured: { width: 175, height: 84 },
    selected: s.id === selected,
    position: { x: s.x, y: s.y },
    data: { label: s.label, kind: s.kind },
  }));
  const edges: Edge[] = graph.connections.map((c) => ({
    ...c,
    label: automation
      ? c.branch?.toUpperCase()
      : (c.weight ?? 1) !== 1
        ? "weight " + c.weight
        : undefined,
    type: "smoothstep",
    style: { stroke: "#7251e9", strokeWidth: 3 },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#7251e9",
      width: 18,
      height: 18,
    },
    interactionWidth: 28,
    labelStyle: { fill: "var(--text)", fontSize: 11, fontWeight: 700 },
    labelBgStyle: { fill: "var(--surface)", fillOpacity: 1 },
    animated: automation,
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
      <div className="panel-head">
        <div className="inline-actions">
          <select
            className="input"
            aria-label="Add node"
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
              Add node…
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
            Auto layout
          </Button>
        </div>
        <span className="muted">Connect purple OUT to green IN</span>
      </div>
      <form
        className="connection-builder"
        onSubmit={(event) => {
          event.preventDefault();
          connect(from, to);
        }}
      >
        <Field label="From node">
          <select
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            required
          >
            <option value="">Choose source…</option>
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
        <Field label="To node">
          <select
            value={to}
            onChange={(event) => setTo(event.target.value)}
            required
          >
            <option value="">Choose destination…</option>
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
        <Button type="submit">Add connection</Button>
        <p className="connection-instructions">
          Drag between the large ports, click OUT then IN, or use this form.
          Arrival starts at its purple OUT port. Exit finishes at its green IN
          port. Arrowheads show the direction. Changes save automatically.
        </p>
        {connectionMessage && (
          <p role="status" className="connection-feedback">
            {connectionMessage}
          </p>
        )}
      </form>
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
            fitViewOptions={{ padding: 0.2, maxZoom: automation ? 1 : 1.4 }}
            minZoom={0.2}
            nodesConnectable
            connectOnClick
            connectionRadius={35}
            connectionLineStyle={{ stroke: "#7251e9", strokeWidth: 3 }}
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
            onConnectStart={(_, connection) =>
              setConnectionMessage(
                connection.handleType === "source"
                  ? "Now choose a green IN port. Arrival sends work from OUT; Exit receives work at IN."
                  : "Now choose a purple OUT port on the previous node. Exit receives the route at IN.",
              )
            }
            onConnectEnd={(_, connection) => {
              if (!connection.isValid)
                setConnectionMessage(
                  "Connection not added. Connect purple OUT to green IN. Start from Arrival OUT and finish at Exit IN. If the route is already in the Connections list, it is already connected.",
                );
            }}
            onNodeClick={(_, n) => setSelected(n.id)}
            onNodesChange={(changes) => {
              const edits = changes.filter(
                (change) =>
                  change.type === "position" || change.type === "remove",
              );
              if (!edits.length) return;
              const next = applyNodeChanges(edits, nodes);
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
            onEdgesChange={(changes) =>
              onChange({
                ...graph,
                connections: applyEdgeChanges(changes, edges).map((e) => ({
                  ...e,
                  branch: graph.connections.find((c) => c.id === e.id)?.branch,
                  weight: graph.connections.find((c) => c.id === e.id)?.weight,
                })),
              })
            }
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
            <div className="form">
              <h3>Node properties</h3>
              {(step.kind === "arrival" || step.kind === "trigger") && (
                <p className="endpoint-help">
                  This is the start of the flow. Connect its purple OUT port to
                  the next node’s green IN port, or choose this node under From
                  node in the connection form.
                </p>
              )}
              {step.kind === "exit" && (
                <p className="endpoint-help">
                  This is the end of the process. Connect the previous
                  activity’s purple OUT port to this node’s green IN port, or
                  choose this node under To node in the connection form.
                </p>
              )}
              <Field label="Label">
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
              <Field
                label={
                  step.kind === "condition"
                    ? "Wait threshold in minutes"
                    : "Processing time in minutes"
                }
              >
                <input
                  type="number"
                  min={0}
                  value={
                    step.kind === "condition"
                      ? (step.threshold ?? 10)
                      : step.duration
                  }
                  onChange={(e) =>
                    onChange({
                      ...graph,
                      steps: graph.steps.map((s) =>
                        s.id === step.id
                          ? {
                              ...s,
                              [step.kind === "condition"
                                ? "threshold"
                                : "duration"]: Number(e.target.value),
                            }
                          : s,
                      ),
                    })
                  }
                />
              </Field>
              <Field label="Assigned resource">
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
                  <option value="">Unlimited capacity</option>
                  {resources
                    .filter((r) => r.kind !== "Inventory")
                    .map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </Field>
              {!automation && (
                <>
                  <Field label="Consumed inventory">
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
                    <Field label="Units consumed per entity">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={step.units ?? 1}
                        onChange={(e) =>
                          onChange({
                            ...graph,
                            steps: graph.steps.map((s) =>
                              s.id === step.id
                                ? {
                                    ...s,
                                    units: Math.max(
                                      1,
                                      Math.round(Number(e.target.value)),
                                    ),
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
              {graph.connections
                .filter((c) => c.source === step.id)
                .map((c) => (
                  <Field
                    key={c.id}
                    label={
                      "Route to " +
                      graph.steps.find((s) => s.id === c.target)?.label
                    }
                  >
                    {!automation ? (
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        aria-label="Route weight"
                        value={c.weight ?? 1}
                        onChange={(e) =>
                          onChange({
                            ...graph,
                            connections: graph.connections.map((edge) =>
                              edge.id === c.id
                                ? {
                                    ...edge,
                                    weight: Math.max(0, Number(e.target.value)),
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
                  onChange({
                    steps: graph.steps.filter((s) => s.id !== step.id),
                    connections: graph.connections.filter(
                      (c) => c.source !== step.id && c.target !== step.id,
                    ),
                  });
                  setSelected(undefined);
                }}
              >
                Delete node
              </Button>
            </div>
          ) : (
            <p className="muted">
              Select a node to edit its properties. Select an edge and press
              Delete to remove a route.
            </p>
          )}
        </aside>
      </div>
      <div className="connection-list">
        <h3>Connections ({graph.connections.length})</h3>
        {!graph.connections.length && (
          <p>
            No routes yet. Connect an arrival through your activities to an
            exit.
          </p>
        )}
        <ul>
          {graph.connections.map((edge) => (
            <li key={edge.id}>
              <span>
                {graph.steps.find((step) => step.id === edge.source)?.label}{" "}
                <strong aria-label="to">→</strong>{" "}
                {graph.steps.find((step) => step.id === edge.target)?.label}
                {edge.branch ? " · " + edge.branch.toUpperCase() : ""}
              </span>
              <Button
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
      </div>
    </>
  );
}
export function ProjectEditor({
  project,
  close,
  notify,
}: {
  project: Project;
  close: () => void;
  notify: (s: string) => void;
}) {
  const save = useRepository((s) => s.save);
  const [tab, setTab] = useState("process");
  function update(p: Project) {
    save("projects", { ...p, updated: new Date().toISOString() });
  }
  return (
    <>
      <PageTitle title={project.name} description={project.description}>
        <Button variant="outline" onClick={close}>
          <ArrowLeft size={15} />
          All projects
        </Button>
        <Button
          onClick={() => {
            update({ ...project, status: "Active" });
            notify("Project saved and activated.");
          }}
        >
          Save project
        </Button>
      </PageTitle>
      <TaskGuide
        title="How to build a process that can run"
        introduction="Each arriving entity follows the connected nodes until it reaches an exit. Activities take time and can compete for people, equipment, or inventory."
        steps={[
          {
            title: "Arrange and connect the process",
            text: "Drag a node to move it. To connect nodes, drag from the purple OUT port on the right of the first node to the green IN port on the left of the next. You can also click OUT then IN, or choose From node and To node above the canvas and click Add connection. Use Add node to extend the process and Auto layout to arrange it. Every reachable path needs an exit.",
          },
          {
            title: "Configure each activity",
            text: "Click an activity to open Node properties. Set Processing time in minutes to the average time for one entity, then choose an Assigned resource. Unlimited capacity allows entities to process without a staffing or machine limit. Actual processing times vary by up to 20% around the configured time.",
          },
          {
            title: "Set resource capacity and cost",
            text: "Open Resources. People and Equipment capacities are the number that can work at the same time. Hourly cost applies per busy resource. For Inventory, set Initial stock and Cost per unit, then return to the activity and choose Consumed inventory and Units consumed per entity.",
          },
          {
            title: "Set routing and use the canvas controls",
            text: "Outgoing route weights set relative chances. Weights 3 and 1 send about 75% and 25% of entities down those routes. Weight 0 disables a route. Use + and − to zoom and Fit View to see the whole graph. Editing stays enabled. Select an edge and press Delete to remove it.",
          },
          {
            title: "Save and test the process",
            text: "Click Save project, then open Simulations and run this project. Start with the default settings. A queue or low throughput can indicate that an activity needs more capacity or a shorter processing time.",
          },
        ]}
        example={
          <p>
            For a warehouse, keep Order received → Waiting queue → Pick items →
            Pack &amp; label → Order shipped. Assign the fulfillment team to
            Pick items. With 2 people and an 8-minute average task, orders can
            wait when they arrive every 3 minutes.
          </p>
        }
        troubleshooting="If a run reports a disconnected route, connect the named node to the next step and check that a path reaches an exit. A route with weight 0 is disabled. Inventory does not replenish during a run, so stock depletion leaves new entities waiting. If nodes are outside the view, click Fit View."
      />
      <div className="panel project-card section-gap">
        <Field label="Project name">
          <input
            value={project.name}
            onChange={(event) =>
              update({ ...project, name: event.target.value })
            }
          />
        </Field>
        <Field label="Project description">
          <textarea
            value={project.description}
            onChange={(event) =>
              update({ ...project, description: event.target.value })
            }
          />
        </Field>
      </div>
      <div className="tabs">
        {["process", "resources"].map((t) => (
          <button
            className={"tab " + (tab === t ? "active" : "")}
            key={t}
            onClick={() => setTab(t)}
          >
            {t === "process" ? "Process model" : "Resources"}
          </button>
        ))}
      </div>
      <section className="panel project-editor-canvas">
        {tab === "process" ? (
          <GraphEditor
            resources={project.resources}
            graph={project.graph}
            onChange={(graph) => update({ ...project, graph })}
          />
        ) : (
          <div className="panel-body form">
            <div className="panel-head">
              <h2>Resource capacity & costs</h2>
              <Button
                onClick={() =>
                  update({
                    ...project,
                    resources: [
                      ...project.resources,
                      {
                        id: uid(),
                        name: "New resource",
                        kind: "People",
                        capacity: 1,
                        hourlyCost: 20,
                      },
                    ],
                  })
                }
              >
                <Plus size={15} />
                Add resource
              </Button>
            </div>
            {project.resources.map((r) => (
              <div className="form-row" key={r.id}>
                <Button
                  variant="ghost"
                  onClick={() =>
                    update({
                      ...project,
                      resources: project.resources.filter(
                        (item) => item.id !== r.id,
                      ),
                      graph: {
                        ...project.graph,
                        steps: project.graph.steps.map((step) => ({
                          ...step,
                          resourceId:
                            step.resourceId === r.id
                              ? undefined
                              : step.resourceId,
                          inventoryId:
                            step.inventoryId === r.id
                              ? undefined
                              : step.inventoryId,
                        })),
                      },
                    })
                  }
                >
                  Remove resource
                </Button>
                <Field label="Resource name">
                  <input
                    value={r.name}
                    onChange={(e) =>
                      update({
                        ...project,
                        resources: project.resources.map((x) =>
                          x.id === r.id ? { ...x, name: e.target.value } : x,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label="Resource type">
                  <select
                    value={r.kind}
                    onChange={(e) =>
                      update({
                        ...project,
                        resources: project.resources.map((x) =>
                          x.id === r.id
                            ? { ...x, kind: e.target.value as Resource["kind"] }
                            : x,
                        ),
                        graph: {
                          ...project.graph,
                          steps: project.graph.steps.map((s) => ({
                            ...s,
                            resourceId:
                              s.resourceId === r.id ? undefined : s.resourceId,
                            inventoryId:
                              s.inventoryId === r.id
                                ? undefined
                                : s.inventoryId,
                          })),
                        },
                      })
                    }
                  >
                    <option>People</option>
                    <option>Equipment</option>
                    <option>Inventory</option>
                  </select>
                </Field>
                {r.kind === "Inventory" && (
                  <Field label="Cost per unit ($)">
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={r.unitCost ?? 0}
                      onChange={(e) =>
                        update({
                          ...project,
                          resources: project.resources.map((x) =>
                            x.id === r.id
                              ? {
                                  ...x,
                                  unitCost: Math.max(0, Number(e.target.value)),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                  </Field>
                )}
                <div className="form-row">
                  <Field
                    label={
                      r.kind === "Inventory" ? "Initial stock" : "Capacity"
                    }
                  >
                    <input
                      type="number"
                      min={r.kind === "Inventory" ? 0 : 1}
                      value={r.capacity}
                      onChange={(e) =>
                        update({
                          ...project,
                          resources: project.resources.map((x) =>
                            x.id === r.id
                              ? {
                                  ...x,
                                  capacity: Math.max(
                                    r.kind === "Inventory" ? 0 : 1,
                                    Math.round(Number(e.target.value)),
                                  ),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                  </Field>
                  <Field label="Cost per hour ($)">
                    <input
                      type="number"
                      min={0}
                      value={r.hourlyCost}
                      onChange={(e) =>
                        update({
                          ...project,
                          resources: project.resources.map((x) =>
                            x.id === r.id
                              ? {
                                  ...x,
                                  hourlyCost: Math.max(
                                    0,
                                    Number(e.target.value),
                                  ),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
