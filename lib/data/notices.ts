import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { notice, noticeSeen } from "../../db/schema";
import type { WorkspaceContext } from "./context";

export async function listNotices(context: WorkspaceContext) {
  const [rows, [seen]] = await Promise.all([
    db
      .select()
      .from(notice)
      .where(eq(notice.organizationId, context.organizationId))
      .orderBy(desc(notice.createdAt))
      .limit(20),
    db
      .select()
      .from(noticeSeen)
      .where(
        and(
          eq(noticeSeen.organizationId, context.organizationId),
          eq(noticeSeen.userId, context.userId),
        ),
      ),
  ]);
  return rows.map((row) => ({
    id: row.id,
    projectId: row.projectId,
    text: row.text,
    created: row.createdAt.toISOString(),
    unread: !seen || row.createdAt > seen.seenAt,
  }));
}
export type NoticeItem = Awaited<ReturnType<typeof listNotices>>[number];

export async function markNoticesSeen(context: WorkspaceContext) {
  const seenAt = new Date();
  await db
    .insert(noticeSeen)
    .values({
      organizationId: context.organizationId,
      userId: context.userId,
      seenAt,
    })
    .onConflictDoUpdate({
      target: [noticeSeen.organizationId, noticeSeen.userId],
      set: { seenAt },
    });
}
