import { and, asc, eq } from "drizzle-orm";
import { db } from "../../db";
import { report, scenario } from "../../db/schema";
import { createComparisonReport } from "../comparison-report";
import { uid, type Scenario } from "../model";
import { checkAdvice } from "../advice-check";
import { settingsOf, shiftOf } from "../settings";
import { applyScenario } from "../scenario-model";
import type { ScenarioChanges } from "../validation";
import { assertCan, notFound, UserError, type WorkspaceContext } from "./context";
import { getProject } from "./projects";
import { insertRuns, simulateRun } from "./runs";

// Every scenario is one simulation inside a single request.
export const scenarioLimit = 10;

const owned = (context: WorkspaceContext, id: string) =>
  and(eq(scenario.id, id), eq(scenario.organizationId, context.organizationId));

export async function listScenarios(
  context: WorkspaceContext,
  projectId: string,
): Promise<Scenario[]> {
  const rows = await db
    .select()
    .from(scenario)
    .where(
      and(
        eq(scenario.projectId, projectId),
        eq(scenario.organizationId, context.organizationId),
      ),
    )
    .orderBy(asc(scenario.createdAt), asc(scenario.id));
  return rows.map((row) => ({
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    interval: row.interval,
    capacity: row.capacity,
    resourceId: row.resourceId ?? undefined,
    runId: row.runId ?? undefined,
  }));
}

export async function createScenario(
  context: WorkspaceContext,
  input: { projectId: string; name: string },
) {
  assertCan(context, "write");
  const model = await getProject(context, input.projectId);
  if (!model) throw notFound("project");
  if ((await listScenarios(context, model.id)).length >= scenarioLimit)
    throw new UserError(
      "A project can hold " +
        scenarioLimit +
        " scenarios. Remove one to add another.",
    );
  const resource = model.resources[0];
  if (!resource)
    throw new UserError("Add a resource to this project before a scenario.");
  const id = uid();
  await db.insert(scenario).values({
    ...input,
    id,
    organizationId: context.organizationId,
    interval: settingsOf(model).interval,
    capacity: resource.capacity,
    resourceId: resource.id,
  });
  return id;
}

export async function saveScenario(
  context: WorkspaceContext,
  { id, ...changes }: ScenarioChanges,
) {
  assertCan(context, "write");
  // The earlier result no longer describes these settings.
  const saved = await db
    .update(scenario)
    .set({ ...changes, runId: null })
    .where(owned(context, id))
    .returning({ id: scenario.id });
  if (!saved.length) throw notFound("scenario");
}

export async function deleteScenario(context: WorkspaceContext, id: string) {
  assertCan(context, "write");
  await db.delete(scenario).where(owned(context, id));
}

/** Runs the current model and every scenario, then saves one report. */
export async function compareScenarios(
  context: WorkspaceContext,
  projectId: string,
) {
  assertCan(context, "write");
  const model = await getProject(context, projectId);
  if (!model) throw notFound("project");
  const scenarios = await listScenarios(context, projectId);
  if (!scenarios.length)
    throw new UserError("Add a scenario before comparing.");
  const baseline = simulateRun(model, shiftOf(model), "Current plan");
  const results = scenarios.map((item) => ({
    scenario: item,
    result: simulateRun(
      applyScenario(model, item),
      { ...shiftOf(model), interval: item.interval },
      item.name,
    ),
  }));
  const created = createComparisonReport(model, baseline, results);
  const comparison = created.comparison!;
  comparison.checks = checkAdvice(model, scenarios, comparison);
  await db.transaction(async (tx) => {
    await insertRuns(tx, context, projectId, [
      baseline,
      ...results.map((item) => item.result),
    ]);
    await tx.insert(report).values({
      id: created.id,
      organizationId: context.organizationId,
      projectId,
      runId: baseline.id,
      name: created.name,
      comparison,
      createdAt: new Date(created.created),
    });
    // Skip any scenario somebody edited while this was running.
    for (const { scenario: item, result } of results)
      await tx
        .update(scenario)
        .set({ runId: result.id })
        .where(
          and(
            owned(context, item.id),
            eq(scenario.interval, item.interval),
            eq(scenario.capacity, item.capacity),
            eq(scenario.name, item.name),
            item.resourceId
              ? eq(scenario.resourceId, item.resourceId)
              : undefined,
          ),
        );
  });
  return created.id;
}
