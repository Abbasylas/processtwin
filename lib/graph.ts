import dagre from "@dagrejs/dagre";
import { uid, type Graph, type Connection } from "./model";

export function connectNodes(
  graph: Graph,
  source: string,
  target: string,
): Graph {
  const from = graph.steps.find((step) => step.id === source);
  const to = graph.steps.find((step) => step.id === target);
  if (!from || !to)
    throw new Error("Choose an existing source and destination node.");
  if (source === target) throw new Error("Choose two different nodes.");
  if (from.kind === "exit")
    throw new Error(
      "An exit finishes the process and cannot have an outgoing route.",
    );
  if (to.kind === "arrival" || to.kind === "trigger")
    throw new Error(
      "Arrivals and triggers start a flow. Choose another destination.",
    );
  if (
    graph.connections.some(
      (edge) => edge.source === source && edge.target === target,
    )
  )
    throw new Error("These nodes are already connected.");
  const connection: Connection = { id: uid(), source, target };
  if (from.kind === "condition") {
    connection.branch = graph.connections.some(
      (edge) => edge.source === source && edge.branch === "yes",
    )
      ? "no"
      : "yes";
  }
  return { ...graph, connections: [...graph.connections, connection] };
}

export function layoutGraph(graph: Graph): Graph {
  const layout = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  layout.setGraph({
    rankdir: "LR",
    ranksep: 110,
    nodesep: 80,
    marginx: 30,
    marginy: 30,
  });
  graph.steps.forEach((step) =>
    layout.setNode(step.id, { width: 175, height: 84 }),
  );
  graph.connections.forEach((edge) => {
    if (layout.hasNode(edge.source) && layout.hasNode(edge.target))
      layout.setEdge(edge.source, edge.target);
  });
  dagre.layout(layout);
  return {
    ...graph,
    steps: graph.steps.map((step) => ({
      ...step,
      x: layout.node(step.id).x - 87.5,
      y: layout.node(step.id).y - 42,
    })),
  };
}
