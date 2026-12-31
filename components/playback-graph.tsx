"use client";
import { ReactFlow, Background, type Node, type Edge } from "@xyflow/react";
import type { Frame, Graph } from "@/lib/model";

export function PlaybackGraph({
  graph,
  frame,
}: {
  graph: Graph;
  frame?: Frame;
}) {
  const nodes: Node[] = graph.steps.map((step) => {
    const state = frame?.nodes?.[step.id];
    return {
      id: step.id,
      position: { x: step.x, y: step.y },
      data: {
        label: (
          <div>
            <strong>{step.label}</strong>
            <p>
              {state?.active ?? 0} active · {state?.waiting ?? 0} waiting
            </p>
            <small>{state?.completed ?? 0} passed</small>
          </div>
        ),
      },
      style: {
        background: "var(--surface)",
        color: "var(--text)",
        borderColor: state?.waiting
          ? "var(--warn)"
          : state?.active
            ? "var(--brand)"
            : "var(--line)",
        width: 175,
      },
    };
  });
  const edges: Edge[] = graph.connections.map((edge) => ({
    ...edge,
    animated: !!frame?.nodes?.[edge.source]?.active,
  }));
  return (
    <div
      className="graph-canvas"
      style={{ height: 240 }}
      aria-label="Process state at the selected playback time"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
      >
        <Background />
      </ReactFlow>
    </div>
  );
}
