import { and, desc, eq } from "drizzle-orm";
import { db, type Transaction } from "../../db";
import { project, run } from "../../db/schema";
import { uid, type Project, type Run, type RunConfig } from "../model";
import { simulate } from "../simulation";
import { assertCan, notFound, UserError, type WorkspaceContext } from "./context";
import { getProject } from "./projects";

/** A run without its frames, which are large and only needed for playback. */
export type RunSummary = Omit<Run, "frames" | "graph" | "breakdown"> & { waiting: number };

const summary = {
  id: run.id,
  projectId: run.projectId,
  name: run.name,
  config: run.config,
  completed: run.completed,
  waiting: run.waiting,
  averageWait: run.averageWait,
  cost: run.cost,
  utilization: run.utilization,
  bottleneck: run.bottleneck,
  createdAt: run.createdAt,
};
const withDate = <T extends { createdAt: Date }>({ createdAt, ...row }: T) => ({
  ...row,
  created: createdAt.toISOString(),
});

export const runValues = (
  organizationId: string,
  { created, ...item }: Run,
): typeof run.$inferInsert => ({
  ...item,
  organizationId,
  waiting: item.frames.at(-1)?.waiting ?? 0,
  createdAt: new Date(created),
});

/** Runs the engine; its validation messages are written for people. */
export function simulateRun(
  model: Project,
  config: RunConfig,
  name: string,
): Run {
  try {
    return {
      ...simulate(model, config),
      id: uid(),
      name,
      created: new Date().toISOString(),
    };
  } catch (error) {
    throw new UserError(
      error instanceof Error ? error.message : "The simulation failed.",
    );
  }
}

/** Saves runs. A project that has run successfully is no longer a draft. */
export async function insertRuns(
  tx: Transaction,
  context: WorkspaceContext,
  projectId: string,
  runs: Run[],
) {
  if (!runs.length) return;
  await tx
    .insert(run)
    .values(runs.map((item) => runValues(context.organizationId, item)));
  await tx
    .update(project)
    .set({ status: "Active" })
    .where(
      and(
        eq(project.id, projectId),
        eq(project.organizationId, context.organizationId),
      ),
    );
}

export async function runProject(
  context: WorkspaceContext,
  request: RunConfig & { projectId: string },
): Promise<Run> {
  assertCan(context, "write");
  const { projectId, ...config } = request;
  const model = await getProject(context, projectId);
  if (!model) throw notFound("project");
  const result = simulateRun(model, config, model.name);
  await db.transaction((tx) => insertRuns(tx, context, projectId, [result]));
  return result;
}

export async function listRuns(
  context: WorkspaceContext,
  projectId: string,
): Promise<RunSummary[]> {
  const rows = await db
    .select(summary)
    .from(run)
    .where(
      and(
        eq(run.projectId, projectId),
        eq(run.organizationId, context.organizationId),
      ),
    )
    .orderBy(desc(run.createdAt));
  return rows.map(withDate);
}

export async function listRecentRuns(
  context: WorkspaceContext,
  limit = 6,
): Promise<RunSummary[]> {
  const rows = await db
    .select(summary)
    .from(run)
    .where(eq(run.organizationId, context.organizationId))
    .orderBy(desc(run.createdAt))
    .limit(limit);
  return rows.map(withDate);
}

export async function getRun(
  context: WorkspaceContext,
  id: string,
): Promise<Run | null> {
  const [row] = await db
    .select()
    .from(run)
    .where(
      and(eq(run.id, id), eq(run.organizationId, context.organizationId)),
    );
  if (!row) return null;
  const { createdAt, graph, breakdown, organizationId: _, waiting: __, ...rest } = row;
  return {
    ...rest,
    graph: graph ?? undefined,
    breakdown: breakdown ?? undefined,
    created: createdAt.toISOString(),
  };
}

export async function getLatestRun(
  context: WorkspaceContext,
  projectId: string,
) {
  const [latest] = await db
    .select({ id: run.id })
    .from(run)
    .where(
      and(
        eq(run.projectId, projectId),
        eq(run.organizationId, context.organizationId),
      ),
    )
    .orderBy(desc(run.createdAt))
    .limit(1);
  return latest ? getRun(context, latest.id) : null;
}
