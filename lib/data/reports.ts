import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { report } from "../../db/schema";
import { uid, type Report } from "../model";
import { assertCan, notFound, type WorkspaceContext } from "./context";
import { getRun } from "./runs";

const owned = (context: WorkspaceContext, id: string) =>
  and(eq(report.id, id), eq(report.organizationId, context.organizationId));

const toReport = (row: typeof report.$inferSelect): Report => ({
  id: row.id,
  runId: row.runId,
  name: row.name,
  created: row.createdAt.toISOString(),
  comparison: row.comparison ?? undefined,
});

export async function listReports(
  context: WorkspaceContext,
  projectId: string,
): Promise<Report[]> {
  const rows = await db
    .select()
    .from(report)
    .where(
      and(
        eq(report.projectId, projectId),
        eq(report.organizationId, context.organizationId),
      ),
    )
    .orderBy(desc(report.createdAt));
  return rows.map(toReport);
}

export async function getReport(
  context: WorkspaceContext,
  id: string,
): Promise<(Report & { projectId: string }) | null> {
  const [row] = await db.select().from(report).where(owned(context, id));
  return row ? { ...toReport(row), projectId: row.projectId } : null;
}

export async function createReport(context: WorkspaceContext, runId: string) {
  assertCan(context, "write");
  const source = await getRun(context, runId);
  if (!source) throw notFound("run");
  const id = uid();
  await db.insert(report).values({
    id,
    organizationId: context.organizationId,
    projectId: source.projectId,
    runId,
    name: source.name,
  });
  return id;
}

export async function deleteReport(context: WorkspaceContext, id: string) {
  assertCan(context, "write");
  await db.delete(report).where(owned(context, id));
}
