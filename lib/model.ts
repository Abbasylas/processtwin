export const industries = [
  "Warehousing",
  "Restaurants",
  "Logistics",
  "Manufacturing",
  "Retail",
  "Customer support",
  "Healthcare administration",
  "General operations",
] as const;
export type Industry = (typeof industries)[number];
export const labelFor = {
  arrival: "Arrival",
  activity: "Activity",
  queue: "Queue",
  decision: "Decision",
  exit: "Exit",
  trigger: "Trigger",
  condition: "Wait threshold",
  simulation: "Run simulation",
  scenario: "Create scenario",
  report: "Generate report",
  notification: "Notify workspace",
  optimize: "Test capacity",
} as const;
export type NodeKind = keyof typeof labelFor;
export type Step = {
  id: string;
  kind: NodeKind;
  label: string;
  x: number;
  y: number;
  duration: number;
  resourceId?: string;
  inventoryId?: string;
  units?: number;
  threshold?: number;
};
export type Connection = {
  id: string;
  source: string;
  target: string;
  branch?: "yes" | "no";
  weight?: number;
};
export type Graph = { steps: Step[]; connections: Connection[] };
export type Resource = {
  id: string;
  name: string;
  kind: "People" | "Equipment" | "Inventory";
  capacity: number;
  hourlyCost: number;
  unitCost?: number;
  /** Whether time is paid for the whole shift or only while in use. */
  paid?: "shift" | "busy";
};
/** What a company tells us about its own costs, days and priorities. */
export type Settings = {
  currency: string;
  /** What one unit of work is called, in the plural: orders, patients. */
  itemName: string;
  /** Length of a normal shift. */
  minutes: number;
  /** Average minutes between arrivals on a normal day. */
  interval: number;
  /** Working days in a month. */
  workdays: number;
  /** Rent, software and other costs of one shift. */
  fixedCost: number;
  /** Employer costs on top of wages, as a percentage. */
  payrollExtra: number;
  /** What each finished item brings in. */
  valuePerItem?: number;
  /** What each item still waiting at the end costs. */
  lossPerWaiting?: number;
  goal: "keep-up" | "profit" | "cost-each" | "wait";
  /** The longest acceptable average wait, in minutes. */
  waitLimit?: number;
};
/** Where a run's cost came from, with the settings it was based on. */
export type Breakdown = {
  settings: Settings;
  fixed: number;
  resources: {
    id: string;
    name: string;
    kind: Resource["kind"];
    capacity: number;
    rate: number;
    paid: "shift" | "busy";
    /** Minutes in use, or units of stock. */
    used: number;
    /** Share of the available time in use, from 0 to 1. */
    busy: number;
    cost: number;
    /** Work was left waiting because this stock was gone. */
    ranOut: boolean;
  }[];
};
export type Project = {
  id: string;
  name: string;
  industry: Industry;
  description: string;
  updated: string;
  status: "Active" | "Draft";
  color?: string;
  graph: Graph;
  demo?: {
    question: string;
    change: string;
    takeaway: string;
    baselineScenarioId: string;
    alternativeScenarioId: string;
  };
  resources: Resource[];
  settings?: Settings;
};
export type RunConfig = { minutes: number; interval: number; seed: number };
export type Frame = {
  nodes?: Record<
    string,
    { active: number; waiting: number; completed: number }
  >;
  inventory?: Record<string, number>;
  minute: number;
  completed: number;
  waiting: number;
  active: number;
  cost: number;
};
export type Run = {
  id: string;
  projectId: string;
  name: string;
  created: string;
  config: RunConfig;
  frames: Frame[];
  completed: number;
  averageWait: number;
  cost: number;
  utilization: number;
  bottleneck: string;
  graph?: Graph;
  breakdown?: Breakdown;
};
export type Scenario = {
  resourceId?: string;
  id: string;
  projectId: string;
  name: string;
  interval: number;
  capacity: number;
  runId?: string;
};
export type Automation = {
  layoutVersion?: 1;
  id: string;
  name: string;
  projectId: string;
  enabled: boolean;
  trigger: "Manual" | "Simulation completed";
  graph: Graph;
};
export type Execution = {
  id: string;
  automationId: string;
  name: string;
  created: string;
  status: "Completed" | "Failed";
  logs: string[];
};
export type Member = {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Editor" | "Viewer";
  status: "Active" | "Invited locally";
};
export const uid = () => globalThis.crypto.randomUUID();
export const defaultConfig: RunConfig = { minutes: 480, interval: 3, seed: 42 };

const patterns: Record<Industry, string[]> = {
  Warehousing: [
    "Order received",
    "Pick items",
    "Pack & label",
    "Order shipped",
  ],
  Restaurants: ["Guest arrives", "Take order", "Prepare meal", "Guest served"],
  Logistics: ["Parcel arrives", "Sort parcel", "Load vehicle", "Dispatch"],
  Manufacturing: ["Work order", "Assemble", "Quality check", "Finished unit"],
  Retail: [
    "Customer arrives",
    "Scan items",
    "Process payment",
    "Sale complete",
  ],
  "Customer support": [
    "Ticket received",
    "Triage request",
    "Resolve ticket",
    "Ticket closed",
  ],
  "Healthcare administration": [
    "Patient checks in",
    "Verify coverage",
    "Process paperwork",
    "Check-in complete",
  ],
  "General operations": [
    "Request received",
    "Review request",
    "Process request",
    "Request complete",
  ],
};

export function projectTemplate(
  industry: Industry,
): Pick<Project, "graph" | "resources"> {
  const [first, work, review, last] = patterns[industry];
  const kinds: NodeKind[] = [
    "arrival",
    "queue",
    "activity",
    "activity",
    "exit",
  ];
  const steps: Step[] = [first, "Waiting queue", work, review, last].map(
    (label, i) => ({
      id: "step-" + i,
      kind: kinds[i],
      label,
      x: i * 225,
      y: 100,
      duration: i === 2 ? 8 : i === 3 ? 4 : 0,
      resourceId: i === 2 ? "operators" : i === 3 ? "stations" : undefined,
    }),
  );
  return {
    resources: [
      {
        id: "operators",
        name:
          industry === "Warehousing" ? "Fulfillment team" : "Operations team",
        kind: "People",
        capacity: 2,
        hourlyCost: 26,
      },
      {
        id: "stations",
        name: "Workstations",
        kind: "Equipment",
        capacity: 2,
        hourlyCost: 12,
      },
    ],
    graph: {
      steps,
      connections: steps.slice(1).map((target, i) => ({
        id: "route-" + i,
        source: steps[i].id,
        target: target.id,
      })),
    },
  };
}
export function automationTemplate(trigger: Automation["trigger"]): Graph {
  const kinds: NodeKind[] =
    trigger === "Manual"
      ? ["trigger", "simulation", "condition", "notification", "report"]
      : ["trigger", "condition", "notification", "report"];
  return {
    steps: kinds.map((kind, i) => ({
      id: kind,
      kind,
      label:
        kind === "condition" ? "Average wait exceeds 10 min" : labelFor[kind],
      x: (kind === "report" ? i - 1 : i) * 225,
      y: kind === "notification" ? 25 : kind === "report" ? 180 : 100,
      duration: 0,
      threshold: 10,
    })),
    connections: [
      ...(trigger === "Manual"
        ? [{ id: "a", source: "trigger", target: "simulation" }]
        : []),
      {
        id: "b",
        source: trigger === "Manual" ? "simulation" : "trigger",
        target: "condition",
      },
      { id: "c", source: "condition", target: "notification", branch: "yes" },
      { id: "d", source: "condition", target: "report", branch: "no" },
    ],
  };
}

export type ScenarioOutcome = {
  runId: string;
  scenarioId?: string;
  name: string;
  config: RunConfig;
  resources: Resource[];
  completed: number;
  averageWait: number;
  utilization: number;
  cost: number;
  waiting: number;
  bottleneck: string;
  breakdown?: Breakdown;
};
export type Report = {
  id: string;
  runId: string;
  name: string;
  created: string;
  comparison?: {
    projectId: string;
    projectName: string;
    baseline: ScenarioOutcome;
    scenarios: ScenarioOutcome[];
    /** How many simulated days were tried, and how many gave this advice. */
    checks?: { tried: number; agreed: number };
  };
};
