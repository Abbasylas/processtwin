"use client";
import {
  ReactFlow,
  Background,
  MarkerType,
  Position,
  type Node,
  type Edge,
} from "@xyflow/react";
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
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        label: (
          <div>
            <strong>{step.label}</strong>
            <p>
              {state?.active ?? 0} in progress, {state?.waiting ?? 0} waiting
            </p>
            <small>{state?.completed ?? 0} done</small>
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
    type: "smoothstep",
    markerEnd: { type: MarkerType.ArrowClosed },
    animated: !!frame?.nodes?.[edge.source]?.active,
  }));
  return (
    <div
      className="graph-canvas playback"
      role="group"
      aria-label="Process state at the selected playback time"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        fitViewOptions={{ padding: 0.06, minZoom: 0.5, maxZoom: 1 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        minZoom={0.2}
      >
        <Background />
      </ReactFlow>
    </div>
  );
}
