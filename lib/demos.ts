import { defaultSettings } from "./settings";
import { simulate } from "./simulation";
import { applyScenario } from "./scenario-model";
import {
  automationTemplate,
  defaultConfig,
  type Automation,
  type Graph,
  type Project,
  type Run,
  type Scenario,
} from "./model";

const created = "2026-12-30T09:00:00.000Z";
function route(source: string, target: string, weight?: number) {
  return { id: source + "-" + target, source, target, weight };
}

export function createDecisionDemos() {
  const support: Project = {
    id: "demo-v2-support",
    name: "Support surge",
    settings: { ...defaultSettings, itemName: "requests" },
    industry: "Customer support",
    description:
      "A shared specialist team handles simple and complex requests. Would a second specialist clear the backlog?",
    status: "Active",
    color: "lavender",
    updated: created,
    resources: [
      {
        id: "specialists",
        name: "Support specialists",
        kind: "People",
        capacity: 1,
        hourlyCost: 30,
      },
    ],
    graph: {
      steps: [
        {
          id: "requests",
          kind: "arrival",
          label: "Support request arrives",
          x: 0,
          y: 160,
          duration: 0,
        },
        {
          id: "waiting",
          kind: "queue",
          label: "Await a specialist",
          x: 225,
          y: 160,
          duration: 0,
        },
        {
          id: "classify",
          kind: "decision",
          label: "Request complexity",
          x: 450,
          y: 160,
          duration: 0,
        },
        {
          id: "simple",
          kind: "activity",
          label: "Resolve simple request",
          x: 675,
          y: 60,
          duration: 4,
          resourceId: "specialists",
        },
        {
          id: "complex",
          kind: "activity",
          label: "Investigate complex request",
          x: 675,
          y: 260,
          duration: 10,
          resourceId: "specialists",
        },
        {
          id: "resolved",
          kind: "exit",
          label: "Customer gets a resolution",
          x: 900,
          y: 160,
          duration: 0,
        },
      ],
      connections: [
        route("requests", "waiting"),
        route("waiting", "classify"),
        route("classify", "simple", 3),
        route("classify", "complex", 1),
        route("simple", "resolved"),
        route("complex", "resolved"),
      ],
    },
    demo: {
      question: "Will one more specialist clear the support backlog?",
      change:
        "Compare one specialist with two, while keeping incoming demand and the process unchanged.",
      takeaway:
        "Test staffing before hiring. Follow the queue in playback, then compare output, wait, and cost per resolved request.",
      baselineScenarioId: "demo-v2-support-baseline",
      alternativeScenarioId: "demo-v2-support-extra",
    },
  };
  const packing: Project = {
    id: "demo-v2-packing",
    name: "Parcel packing",
    settings: {
      ...defaultSettings,
      itemName: "orders",
      goal: "profit",
      valuePerItem: 5,
    },
    industry: "Warehousing",
    description:
      "Orders stop when boxes run out, even while packers are available. Compare 40 boxes with enough stock for the shift.",
    status: "Active",
    color: "peach",
    updated: created,
    resources: [
      {
        id: "boxes",
        name: "Shipping boxes",
        kind: "Inventory",
        capacity: 40,
        hourlyCost: 0,
        unitCost: 1.2,
      },
      {
        id: "packer",
        name: "Packing operator",
        kind: "People",
        capacity: 1,
        hourlyCost: 24,
      },
      {
        id: "printer",
        name: "Label station",
        kind: "Equipment",
        capacity: 1,
        hourlyCost: 6,
      },
    ],
    graph: {
      steps: [
        {
          id: "orders",
          kind: "arrival",
          label: "Order ready to ship",
          x: 0,
          y: 100,
          duration: 0,
        },
        {
          id: "queue",
          kind: "queue",
          label: "Orders awaiting packaging",
          x: 225,
          y: 100,
          duration: 0,
        },
        {
          id: "pack",
          kind: "activity",
          label: "Pack with one box",
          x: 450,
          y: 100,
          duration: 2,
          resourceId: "packer",
          inventoryId: "boxes",
          units: 1,
        },
        {
          id: "label",
          kind: "activity",
          label: "Print shipping label",
          x: 675,
          y: 100,
          duration: 0.5,
          resourceId: "printer",
        },
        {
          id: "ship",
          kind: "exit",
          label: "Parcel dispatched",
          x: 900,
          y: 100,
          duration: 0,
        },
      ],
      connections: [
        route("orders", "queue"),
        route("queue", "pack"),
        route("pack", "label"),
        route("label", "ship"),
      ],
    },
    demo: {
      question: "Is the queue caused by staffing or by missing boxes?",
      change:
        "Keep the same packer and label station. Change initial shipping-box stock from 40 to 180.",
      takeaway:
        "Avoid treating every queue as a staffing problem. Watch inventory fall to zero and see why work stops despite spare labor capacity.",
      baselineScenarioId: "demo-v2-packing-baseline",
      alternativeScenarioId: "demo-v2-packing-stock",
    },
  };
  const clinic: Project = {
    id: "demo-v2-clinic",
    name: "Clinic registration",
    settings: {
      ...defaultSettings,
      itemName: "patients",
      waitLimit: 15,
    },
    industry: "Healthcare administration",
    description:
      "A fast check-in desk feeds a slower insurance-review step. Compare adding another receptionist with adding review capacity.",
    status: "Active",
    color: "mint",
    updated: created,
    resources: [
      {
        id: "reviewers",
        name: "Insurance reviewers",
        kind: "People",
        capacity: 1,
        hourlyCost: 32,
      },
      {
        id: "reception",
        name: "Reception staff",
        kind: "People",
        capacity: 2,
        hourlyCost: 22,
      },
    ],
    graph: {
      steps: [
        {
          id: "patient",
          kind: "arrival",
          label: "Patient arrives",
          x: 0,
          y: 100,
          duration: 0,
        },
        {
          id: "checkin",
          kind: "activity",
          label: "Check registration details",
          x: 225,
          y: 100,
          duration: 2,
          resourceId: "reception",
        },
        {
          id: "reviewqueue",
          kind: "queue",
          label: "Wait for insurance review",
          x: 450,
          y: 100,
          duration: 0,
        },
        {
          id: "review",
          kind: "activity",
          label: "Verify insurance coverage",
          x: 675,
          y: 100,
          duration: 6,
          resourceId: "reviewers",
        },
        {
          id: "ready",
          kind: "exit",
          label: "Administration complete",
          x: 900,
          y: 100,
          duration: 0,
        },
      ],
      connections: [
        route("patient", "checkin"),
        route("checkin", "reviewqueue"),
        route("reviewqueue", "review"),
        route("review", "ready"),
      ],
    },
    demo: {
      question: "Which role needs more people?",
      change:
        "Compare the baseline, an extra receptionist, and a second insurance reviewer.",
      takeaway:
        "Spend on the bottleneck. More front-desk capacity leaves the slow review step unchanged; increasing review capacity can improve the whole process.",
      baselineScenarioId: "demo-v2-clinic-baseline",
      alternativeScenarioId: "demo-v2-clinic-review",
    },
  };
  const projects = [support, packing, clinic];
  const scenarios: Scenario[] = [
    {
      id: "demo-v2-support-baseline",
      projectId: support.id,
      name: "One specialist",
      resourceId: "specialists",
      capacity: 1,
      interval: 3,
    },
    {
      id: "demo-v2-support-extra",
      projectId: support.id,
      name: "Two specialists",
      resourceId: "specialists",
      capacity: 2,
      interval: 3,
    },
    {
      id: "demo-v2-packing-baseline",
      projectId: packing.id,
      name: "40 boxes",
      resourceId: "boxes",
      capacity: 40,
      interval: 3,
    },
    {
      id: "demo-v2-packing-stock",
      projectId: packing.id,
      name: "180 boxes",
      resourceId: "boxes",
      capacity: 180,
      interval: 3,
    },
    {
      id: "demo-v2-clinic-baseline",
      projectId: clinic.id,
      name: "One reviewer",
      resourceId: "reviewers",
      capacity: 1,
      interval: 3,
    },
    {
      id: "demo-v2-clinic-reception",
      projectId: clinic.id,
      name: "Extra receptionist",
      resourceId: "reception",
      capacity: 3,
      interval: 3,
    },
    {
      id: "demo-v2-clinic-review",
      projectId: clinic.id,
      name: "Two reviewers",
      resourceId: "reviewers",
      capacity: 2,
      interval: 3,
    },
  ];
  const runs: Run[] = scenarios.map((scenario, index) => {
    const project = projects.find((item) => item.id === scenario.projectId)!;
    const run = {
      ...simulate(applyScenario(project, scenario), defaultConfig),
      id: scenario.id + "-run",
      name: scenario.name,
      created: new Date(Date.parse(created) + index * 60000).toISOString(),
    };
    scenario.runId = run.id;
    return run;
  });
  const monitor: Graph = automationTemplate("Simulation completed");
  monitor.steps = monitor.steps.map((step) =>
    step.kind === "notification"
      ? { ...step, label: "Support backlog needs a staffing review" }
      : step,
  );
  const stockReport: Graph = {
    steps: [
      {
        id: "trigger",
        kind: "trigger",
        label: "Start stockout review",
        x: 0,
        y: 100,
        duration: 0,
      },
      {
        id: "simulation",
        kind: "simulation",
        label: "Test packing with current stock",
        x: 225,
        y: 100,
        duration: 0,
      },
      {
        id: "report",
        kind: "report",
        label: "Save the packing outcome",
        x: 450,
        y: 100,
        duration: 0,
      },
    ],
    connections: [
      route("trigger", "simulation"),
      route("simulation", "report"),
    ],
  };
  const automations: Automation[] = [
    {
      id: "demo-v2-support-monitor",
      projectId: support.id,
      name: "Warn when the wait passes 10 minutes",
      trigger: "Simulation completed",
      enabled: true,
      graph: monitor,
    },
    {
      id: "demo-v2-stock-review",
      projectId: packing.id,
      name: "Run and save a report",
      trigger: "Manual",
      enabled: false,
      graph: stockReport,
    },
  ];
  return {
    projects,
    scenarios,
    runs,
    automations,
    reports: runs.map((run) => ({
      id: run.id + "-report",
      runId: run.id,
      name: run.name + " review",
      created: run.created,
    })),
    executions: [],
    notices: [
      {
        id: "demo-v2-welcome",
        text: "Three new decision demos are ready. Open Projects, choose a demo, and compare its prepared scenarios.",
        created,
        read: false,
      },
    ],
  };
}
