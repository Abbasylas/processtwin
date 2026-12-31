import type { Frame, Project, Run, RunConfig, Step } from "./model";
import { paidFor, settingsOf } from "./settings";

type Event = {
  time: number;
  entity: number;
  step: Step;
  type: "arrive" | "enter" | "release";
};

export function simulate(
  project: Project,
  config: RunConfig,
): Omit<Run, "id" | "name" | "created"> {
  const { minutes, interval, seed } = config;
  const settings = settingsOf(project);
  // Other costs are given per normal shift; a longer run takes its share.
  const fixed = (settings.fixedCost * minutes) / settings.minutes;
  if (
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 10080 ||
    !Number.isFinite(interval) ||
    interval < 0.25 ||
    !Number.isInteger(seed)
  ) {
    throw new Error(
      "Enter a duration of 1–10,080 minutes, an interval of at least 0.25 minutes, and a whole-number seed.",
    );
  }
  const { steps, connections } = project.graph;
  const byId = new Map(steps.map((step) => [step.id, step]));
  const resources = new Map(
    project.resources.map((resource) => [
      resource.id,
      {
        ...resource,
        paid: paidFor(resource),
        active: 0,
        stock: resource.capacity,
        used: 0,
        spent: 0,
      },
    ]),
  );
  for (const resource of resources.values()) {
    if (
      !Number.isInteger(resource.capacity) ||
      resource.capacity < 0 ||
      (resource.kind !== "Inventory" && resource.capacity < 1) ||
      !Number.isFinite(resource.hourlyCost) ||
      resource.hourlyCost < 0 ||
      !Number.isFinite(resource.unitCost ?? 0) ||
      (resource.unitCost ?? 0) < 0
    )
      throw new Error(
        "Resources need valid whole-number capacity and nonnegative costs.",
      );
  }
  for (const step of steps) {
    if (!Number.isFinite(step.duration) || step.duration < 0)
      throw new Error("Processing times must be finite and nonnegative.");
    if (
      step.resourceId &&
      (!resources.has(step.resourceId) ||
        resources.get(step.resourceId)?.kind === "Inventory")
    )
      throw new Error(
        "Assign a people or equipment resource to " + step.label + ".",
      );
    if (
      step.inventoryId &&
      resources.get(step.inventoryId)?.kind !== "Inventory"
    )
      throw new Error("Assign valid inventory to " + step.label + ".");
    if (
      step.inventoryId &&
      (!Number.isInteger(step.units ?? 1) || (step.units ?? 1) < 1)
    )
      throw new Error("Inventory consumption must be a positive whole number.");
  }
  for (const edge of connections) {
    if (
      !byId.has(edge.source) ||
      !byId.has(edge.target) ||
      !Number.isFinite(edge.weight ?? 1) ||
      (edge.weight ?? 1) < 0
    )
      throw new Error("Routes need valid endpoints and nonnegative weights.");
  }
  const routes = new Map(
    steps.map((step) => [
      step.id,
      connections.filter(
        (edge) => edge.source === step.id && (edge.weight ?? 1) > 0,
      ),
    ]),
  );
  const arrivals = steps.filter((step) => step.kind === "arrival");
  if (!arrivals.length)
    throw new Error("Add an arrival before running the model.");
  for (const arrival of arrivals) {
    const seen = new Set<string>();
    const pending = [arrival];
    while (pending.length) {
      const step = pending.pop()!;
      if (seen.has(step.id)) continue;
      seen.add(step.id);
      const edges = routes.get(step.id) ?? [];
      if (step.kind !== "exit" && !edges.length)
        throw new Error(
          "Every arrival needs a route to an exit. Connect " + step.label + ".",
        );
      pending.push(...edges.map((edge) => byId.get(edge.target)!));
    }
    if (!steps.some((step) => step.kind === "exit" && seen.has(step.id)))
      throw new Error("Every arrival needs a route to an exit.");
  }
  let randomState = seed >>> 0;
  function random() {
    randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    return randomState / 4294967296;
  }
  const events: Event[] = [];
  const waitingEvents: Event[] = [];
  const frames: Frame[] = [];
  const nodeState = Object.fromEntries(
    steps.map((step) => [step.id, { active: 0, waiting: 0, completed: 0 }]),
  );
  const waits = new Map<string, number>();
  let entity = 0,
    completed = 0,
    active = 0,
    cost = 0,
    busy = 0,
    totalWait = 0,
    starts = 0,
    processed = 0,
    clock = 0;
  function advance(time: number) {
    const elapsed = time - clock;
    for (const resource of resources.values()) {
      if (resource.kind !== "Inventory") {
        busy += resource.active * elapsed;
        resource.used += resource.active * elapsed;
        const paid =
          resource.paid === "shift" ? resource.capacity : resource.active;
        const rate =
          resource.kind === "People"
            ? resource.hourlyCost * (1 + settings.payrollExtra / 100)
            : resource.hourlyCost;
        const amount = (paid * rate * elapsed) / 60;
        resource.spent += amount;
        cost += amount;
      }
    }
    cost += (fixed * elapsed) / minutes;
    clock = time;
  }
  function schedule(event: Event) {
    let left = 0;
    let right = events.length;
    while (left < right) {
      const middle = (left + right) >>> 1;
      if (events[middle].time >= event.time) left = middle + 1;
      else right = middle;
    }
    events.splice(left, 0, event);
  }
  function route(event: Event) {
    const choices = routes.get(event.step.id) ?? [];
    const total = choices.reduce((sum, edge) => sum + (edge.weight ?? 1), 0);
    let draw = random() * total;
    const edge =
      choices.find((choice) => {
        draw -= choice.weight ?? 1;
        return draw < 0;
      }) ?? choices.at(-1);
    if (edge)
      schedule({
        ...event,
        step: byId.get(edge.target)!,
        time: event.time + 0.01,
        type: "enter",
      });
  }
  function available(step: Step) {
    const resource = resources.get(step.resourceId ?? "");
    const inventory = resources.get(step.inventoryId ?? "");
    return (
      (!resource || resource.active < resource.capacity) &&
      (!inventory || inventory.stock >= (step.units ?? 1))
    );
  }
  function start(event: Event, now: number) {
    const { step } = event;
    const resource = resources.get(step.resourceId ?? "");
    const inventory = resources.get(step.inventoryId ?? "");
    if (resource) resource.active++;
    if (inventory) {
      inventory.stock -= step.units ?? 1;
      const amount = (step.units ?? 1) * (inventory.unitCost ?? 0);
      inventory.used += step.units ?? 1;
      inventory.spent += amount;
      cost += amount;
    }
    active++;
    nodeState[step.id].active++;
    starts++;
    const wait = now - event.time;
    totalWait += wait;
    waits.set(step.label, (waits.get(step.label) ?? 0) + wait);
    schedule({
      ...event,
      time: now + Math.max(0.05, step.duration * (0.8 + random() * 0.4)),
      type: "release",
    });
  }
  arrivals.forEach((step) =>
    schedule({ step, time: 0, entity: 0, type: "arrive" }),
  );
  const stride = Math.max(1, Math.ceil(minutes / 120));
  for (
    let minute = 0;
    minute <= minutes;
    minute = Math.min(minutes, minute + stride)
  ) {
    while (events.length && events[events.length - 1].time <= minute) {
      if (++processed > 250000)
        throw new Error(
          "The run exceeded the event limit. Check the model for a routing loop.",
        );
      const event = events.pop()!;
      advance(event.time);
      const state = nodeState[event.step.id];
      if (event.type === "arrive") {
        route({ ...event, entity: ++entity });
        schedule({
          ...event,
          time: event.time + interval * (0.75 + random() * 0.5),
        });
      } else if (event.type === "release") {
        active--;
        state.active--;
        state.completed++;
        const resource = resources.get(event.step.resourceId ?? "");
        if (resource) resource.active--;
        for (let index = 0; index < waitingEvents.length;) {
          const next = waitingEvents[index];
          if (available(next.step)) {
            waitingEvents.splice(index, 1);
            nodeState[next.step.id].waiting--;
            start(next, event.time);
          } else index++;
        }
        route(event);
      } else if (event.step.kind === "exit") {
        completed++;
        state.completed++;
      } else if (
        event.step.kind === "activity" ||
        (event.step.kind === "queue" && event.step.duration > 0)
      ) {
        if (available(event.step)) start(event, event.time);
        else {
          waitingEvents.push(event);
          state.waiting++;
        }
      } else {
        state.completed++;
        route(event);
      }
    }
    advance(minute);
    frames.push({
      minute,
      completed,
      waiting: waitingEvents.length,
      active,
      cost,
      nodes: structuredClone(nodeState),
      inventory: Object.fromEntries(
        [...resources.values()]
          .filter((resource) => resource.kind === "Inventory")
          .map((resource) => [resource.id, resource.stock]),
      ),
    });
    if (minute === minutes) break;
  }
  for (const event of waitingEvents)
    waits.set(
      event.step.label,
      (waits.get(event.step.label) ?? 0) + minutes - event.time,
    );
  const capacity = [...resources.values()]
    .filter((resource) => resource.kind !== "Inventory")
    .reduce((sum, resource) => sum + resource.capacity, 0);
  const bottleneck = [...waits].sort((a, b) => b[1] - a[1])[0];
  return {
    projectId: project.id,
    config,
    frames,
    completed,
    averageWait: totalWait / Math.max(1, starts),
    cost,
    utilization: capacity ? busy / (capacity * minutes) : 0,
    bottleneck: bottleneck?.[1] > 0 ? bottleneck[0] : "None observed",
    graph: structuredClone(project.graph),
    breakdown: {
      settings,
      fixed,
      resources: [...resources.values()].map((item) => ({
        id: item.id,
        name: item.name,
        kind: item.kind,
        capacity: item.capacity,
        rate: item.kind === "Inventory" ? (item.unitCost ?? 0) : item.hourlyCost,
        paid: item.paid,
        used: item.used,
        busy:
          item.kind === "Inventory"
            ? 0
            : item.used / (item.capacity * minutes),
        cost: item.spent,
        ranOut: waitingEvents.some(
          ({ step }) =>
            step.inventoryId === item.id && item.stock < (step.units ?? 1),
        ),
      })),
    },
  };
}
