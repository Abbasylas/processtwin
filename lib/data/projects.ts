import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { project, scenario } from "../../db/schema";
import { defaultSettings, settingsOf } from "../settings";
import { projectTemplate, uid, type Industry, type Project } from "../model";
import type { ProjectChanges } from "../validation";
import { assertCan, conflict, notFound, type WorkspaceContext } from "./context";

export type StoredProject = Project & { version: number };
export type ProjectSummary = Pick<
  Project,
  "id" | "name" | "industry" | "description" | "status" | "updated"
>;

const owned = (context: WorkspaceContext, id: string) =>
  and(eq(project.id, id), eq(project.organizationId, context.organizationId));

export async function listProjects(
  context: WorkspaceContext,
): Promise<ProjectSummary[]> {
  const rows = await db
    .select({
      id: project.id,
      name: project.name,
      industry: project.industry,
      description: project.description,
      status: project.status,
      updatedAt: project.updatedAt,
    })
    .from(project)
    .where(eq(project.organizationId, context.organizationId))
    .orderBy(desc(project.updatedAt));
  return rows.map(({ updatedAt, ...row }) => ({
    ...row,
    updated: updatedAt.toISOString(),
  }));
}

export async function getProject(
  context: WorkspaceContext,
  id: string,
): Promise<StoredProject | null> {
  const [row] = await db.select().from(project).where(owned(context, id));
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    industry: row.industry,
    description: row.description,
    status: row.status,
    graph: row.graph,
    resources: row.resources,
    settings: row.settings ?? undefined,
    demo: row.demo ?? undefined,
    version: row.version,
    updated: row.updatedAt.toISOString(),
  };
}

export async function createProject(
  context: WorkspaceContext,
  input: { name: string; industry: Industry; description: string },
) {
  assertCan(context, "write");
  const id = uid();
  await db.insert(project).values({
    ...input,
    ...projectTemplate(input.industry),
    settings: defaultSettings,
    id,
    organizationId: context.organizationId,
    status: "Draft",
  });
  return id;
}

export async function saveProject(
  context: WorkspaceContext,
  { id, version, ...changes }: ProjectChanges,
) {
  assertCan(context, "write");
  const saved = await db.transaction(async (tx) => {
    const [before] = await tx
      .select({ settings: project.settings })
      .from(project)
      .where(and(owned(context, id), eq(project.version, version)))
      .for("update");
    if (!before) return null;
    // Options that follow the project's normal demand keep following it.
    const from = settingsOf({ settings: before.settings ?? undefined }).interval;
    if (changes.settings.interval !== from)
      await tx
        .update(scenario)
        .set({ interval: changes.settings.interval, runId: null })
        .where(
          and(
            eq(scenario.projectId, id),
            eq(scenario.organizationId, context.organizationId),
            eq(scenario.interval, from),
          ),
        );
    const [row] = await tx
      .update(project)
      .set({
        ...changes,
        version: sql`${project.version} + 1`,
        updatedAt: new Date(),
      })
      .where(owned(context, id))
      .returning({ version: project.version });
    return row.version;
  });
  if (saved !== null) return saved;
  throw (await getProject(context, id)) ? conflict() : notFound("project");
}

/** Copies the model and its scenarios. Results stay with the original. */
export async function duplicateProject(context: WorkspaceContext, id: string) {
  assertCan(context, "write");
  return db.transaction(async (tx) => {
    const [source] = await tx.select().from(project).where(owned(context, id));
    if (!source) throw notFound("project");
    const scenarios = await tx
      .select()
      .from(scenario)
      .where(eq(scenario.projectId, id))
      .orderBy(asc(scenario.createdAt));
    const copyId = uid();
    const ids = new Map(scenarios.map((item) => [item.id, uid()]));
    const baseline = ids.get(source.demo?.baselineScenarioId ?? "");
    const alternative = ids.get(source.demo?.alternativeScenarioId ?? "");
    await tx.insert(project).values({
      ...source,
      id: copyId,
      name: source.name.slice(0, 115) + " copy",
      status: "Draft",
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      demo:
        source.demo && baseline && alternative
          ? {
              ...source.demo,
              baselineScenarioId: baseline,
              alternativeScenarioId: alternative,
            }
          : null,
    });
    if (scenarios.length)
      await tx.insert(scenario).values(
        scenarios.map((item) => ({
          ...item,
          id: ids.get(item.id)!,
          projectId: copyId,
          runId: null,
        })),
      );
    return copyId;
  });
}

export async function deleteProject(context: WorkspaceContext, id: string) {
  assertCan(context, "write");
  await db.delete(project).where(owned(context, id));
}
