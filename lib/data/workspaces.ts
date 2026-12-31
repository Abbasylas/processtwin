import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  automation,
  invitation,
  member,
  notice,
  organization,
  project,
  report,
  run,
  scenario,
  user,
} from "../../db/schema";
import { createExamples } from "../examples";
import { uid } from "../model";
import { toRole } from "../permissions";
import { assertCan, type WorkspaceContext } from "./context";
import { runValues } from "./runs";

export async function listMemberships(userId: string) {
  const rows = await db
    .select({
      id: organization.id,
      name: organization.name,
      role: member.role,
    })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .where(eq(member.userId, userId))
    .orderBy(asc(member.createdAt), asc(member.id));
  return rows.map((row) => ({ ...row, role: toRole(row.role) }));
}

/**
 * Gives a person without a workspace their own, with the worked examples.
 * All-or-nothing and locked per person, so retries never leave duplicates.
 */
export async function ensureWorkspace(person: {
  id: string;
  name: string;
  workspaceName?: string | null;
}) {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${person.id}, 0))`,
    );
    const [existing] = await tx
      .select({ id: member.id })
      .from(member)
      .where(eq(member.userId, person.id))
      .limit(1);
    if (existing) return;

    const organizationId = uid();
    const now = new Date();
    await tx.insert(organization).values({
      id: organizationId,
      name: person.workspaceName?.trim() || person.name + "’s workspace",
      slug: organizationId,
      createdAt: now,
    });
    await tx.insert(member).values({
      id: uid(),
      organizationId,
      userId: person.id,
      role: "owner",
      createdAt: now,
    });
    const examples = createExamples(now);
    await tx.insert(project).values(
      examples.projects.map((item, index) => ({
        id: item.id,
        organizationId,
        name: item.name,
        industry: item.industry,
        description: item.description,
        status: item.status,
        graph: item.graph,
        resources: item.resources,
        settings: item.settings,
        demo: item.demo,
        updatedAt: new Date(now.getTime() - index * 1000),
      })),
    );
    await tx
      .insert(run)
      .values(examples.runs.map((item) => runValues(organizationId, item)));
    await tx.insert(scenario).values(
      examples.scenarios.map((item, index) => ({
        ...item,
        organizationId,
        createdAt: new Date(now.getTime() + index),
      })),
    );
    await tx.insert(report).values(
      examples.reports.map((item) => ({
        id: item.id,
        organizationId,
        projectId: item.projectId,
        runId: item.runId,
        name: item.name,
        comparison: item.comparison,
        createdAt: now,
      })),
    );
    await tx.insert(automation).values(
      examples.automations.map((item) => ({
        id: item.id,
        organizationId,
        projectId: item.projectId,
        name: item.name,
        enabled: item.enabled,
        trigger: item.trigger,
        graph: item.graph,
      })),
    );
    await tx.insert(notice).values({
      id: uid(),
      organizationId,
      text: "Your workspace is ready. Open one of the three examples to see how a comparison works.",
    });
  });
}

export async function listTeam(context: WorkspaceContext) {
  const members = await db
    .select({
      id: member.id,
      userId: member.userId,
      name: user.name,
      email: user.email,
      role: member.role,
    })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(member.organizationId, context.organizationId))
    .orderBy(asc(member.createdAt), asc(member.id));
  return members.map((row) => ({ ...row, role: toRole(row.role) }));
}

export async function listPendingInvitations(context: WorkspaceContext) {
  assertCan(context, "manage");
  const rows = await db
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, context.organizationId),
        eq(invitation.status, "pending"),
      ),
    );
  return rows
    .filter((row) => row.expiresAt > new Date())
    .map((row) => ({
      id: row.id,
      email: row.email,
      role: toRole(row.role ?? ""),
    }));
}

/** For the invitation page. The unguessable id is the proof of access. */
export async function findInvitation(id: string) {
  const [row] = await db
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      organizationName: organization.name,
    })
    .from(invitation)
    .innerJoin(organization, eq(organization.id, invitation.organizationId))
    .where(eq(invitation.id, id));
  if (!row || row.status !== "pending" || row.expiresAt < new Date())
    return null;
  return {
    id: row.id,
    email: row.email,
    role: toRole(row.role ?? ""),
    organizationName: row.organizationName,
  };
}
