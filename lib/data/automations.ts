import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  automation,
  execution,
  notice,
  report,
  scenario,
} from "../../db/schema";
import { executeAutomation } from "../automation";
import { layoutGraph } from "../graph";
import {
  automationTemplate,
  uid,
  type Automation,
  type Execution,
  type Run,
} from "../model";
import { shiftOf } from "../settings";
import type { AutomationChanges } from "../validation";
import { assertCan, conflict, notFound, type WorkspaceContext } from "./context";
import { getProject } from "./projects";
import { getLatestRun, insertRuns, simulateRun } from "./runs";

export type StoredAutomation = Automation & { version: number };

const owned = (context: WorkspaceContext, id: string) =>
  and(
    eq(automation.id, id),
    eq(automation.organizationId, context.organizationId),
  );
const toAutomation = (
  row: typeof automation.$inferSelect,
): StoredAutomation => ({
  id: row.id,
  projectId: row.projectId,
  name: row.name,
  enabled: row.enabled,
  trigger: row.trigger,
  graph: row.graph,
  version: row.version,
});

export async function listAutomations(
  context: WorkspaceContext,
  projectId: string,
) {
  const rows = await db
    .select()
    .from(automation)
    .where(
      and(
        eq(automation.projectId, projectId),
        eq(automation.organizationId, context.organizationId),
      ),
    )
    .orderBy(desc(automation.createdAt), desc(automation.id));
  return rows.map(toAutomation);
}

export async function listExecutions(
  context: WorkspaceContext,
  projectId: string,
): Promise<Execution[]> {
  const rows = await db
    .select()
    .from(execution)
    .where(
      and(
        eq(execution.organizationId, context.organizationId),
        inArray(
          execution.automationId,
          db
            .select({ id: automation.id })
            .from(automation)
            .where(eq(automation.projectId, projectId)),
        ),
      ),
    )
    .orderBy(desc(execution.createdAt))
    .limit(30);
  return rows.map((row) => ({
    id: row.id,
    automationId: row.automationId,
    name: row.name,
    status: row.status,
    logs: row.logs,
    created: row.createdAt.toISOString(),
  }));
}

export async function createAutomation(
  context: WorkspaceContext,
  projectId: string,
) {
  assertCan(context, "write");
  if (!(await getProject(context, projectId))) throw notFound("project");
  const id = uid();
  await db.insert(automation).values({
    id,
    organizationId: context.organizationId,
    projectId,
    name: "New automation",
    trigger: "Manual",
    graph: layoutGraph(automationTemplate("Manual")),
  });
  return id;
}

export async function saveAutomation(
  context: WorkspaceContext,
  { id, version, ...changes }: AutomationChanges,
) {
  assertCan(context, "write");
  const [saved] = await db
    .update(automation)
    .set({ ...changes, version: sql`${automation.version} + 1` })
    .where(and(owned(context, id), eq(automation.version, version)))
    .returning({ version: automation.version });
  if (saved) return saved.version;
  const [existing] = await db
    .select({ id: automation.id })
    .from(automation)
    .where(owned(context, id));
  throw existing ? conflict() : notFound("automation");
}

export async function setAutomationEnabled(
  context: WorkspaceContext,
  id: string,
  enabled: boolean,
) {
  assertCan(context, "write");
  await db.update(automation).set({ enabled }).where(owned(context, id));
}

export async function deleteAutomation(context: WorkspaceContext, id: string) {
  assertCan(context, "write");
  await db.delete(automation).where(owned(context, id));
}

/** Runs a workflow, collecting its output, then saves everything together. */
async function execute(
  context: WorkspaceContext,
  workflow: Automation,
  initialRun?: Run,
) {
  const model = await getProject(context, workflow.projectId);
  if (!model) throw notFound("project");
  const { organizationId } = context;
  const runs: Run[] = [];
  const reports: (typeof report.$inferInsert)[] = [];
  const scenarios: (typeof scenario.$inferInsert)[] = [];
  const notices: (typeof notice.$inferInsert)[] = [];
  const shared = { organizationId, projectId: model.id };

  const result = await executeAutomation(
    workflow,
    {
      simulate: async () => {
        const run = simulateRun(model, shiftOf(model), workflow.name);
        runs.push(run);
        return run;
      },
      optimize: async (baseline) => {
        const candidates = [1, 2].map((increase) =>
          simulateRun(
            {
              ...model,
              resources: model.resources.map((resource) => ({
                ...resource,
                capacity: resource.capacity + increase,
              })),
            },
            baseline?.config ?? shiftOf(model),
            workflow.name + ", capacity +" + increase,
          ),
        );
        runs.push(...candidates);
        return [...candidates].sort(
          (a, b) => b.completed - a.completed || a.averageWait - b.averageWait,
        )[0];
      },
      scenario: () => {
        const resource = model.resources[0];
        scenarios.push({
          ...shared,
          id: uid(),
          name: workflow.name,
          interval: initialRun?.config.interval ?? shiftOf(model).interval,
          capacity: (resource?.capacity ?? 1) + 1,
          resourceId: resource?.id,
        });
        return "Scenario created";
      },
      report: (run) => {
        if (!run)
          throw new Error("Run a simulation before generating a report.");
        reports.push({
          ...shared,
          id: uid(),
          runId: run.id,
          name: workflow.name,
        });
        return "Report generated";
      },
      notify: (text) => {
        notices.push({ ...shared, id: uid(), text });
      },
    },
    initialRun,
  );
  await db.transaction(async (tx) => {
    await insertRuns(tx, context, model.id, runs);
    if (reports.length) await tx.insert(report).values(reports);
    if (scenarios.length) await tx.insert(scenario).values(scenarios);
    if (notices.length) await tx.insert(notice).values(notices);
    await tx.insert(execution).values({
      id: uid(),
      organizationId,
      automationId: workflow.id,
      name: workflow.name,
      ...result,
    });
  });
  return result;
}

export async function runAutomation(context: WorkspaceContext, id: string) {
  assertCan(context, "write");
  const [row] = await db.select().from(automation).where(owned(context, id));
  if (!row) throw notFound("automation");
  const latest = await getLatestRun(context, row.projectId);
  return execute(context, toAutomation(row), latest ?? undefined);
}

/** Starts the project's enabled "Simulation completed" workflows. */
export async function dispatchRunCompleted(
  context: WorkspaceContext,
  completed: Run,
) {
  const workflows = await listAutomations(context, completed.projectId);
  for (const workflow of workflows)
    if (workflow.enabled && workflow.trigger === "Simulation completed")
      await execute(context, workflow, completed);
}
