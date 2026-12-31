import type { Metadata } from "next";
import { TeamBoard } from "@/components/team-board";
import { listPendingInvitations, listTeam } from "@/lib/data/workspaces";
import { can } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Team" };
export default async function TeamPage() {
  const { context } = await requireWorkspace();
  const canManage = can(context.role, "manage");
  const [people, invitations] = await Promise.all([
    listTeam(context),
    canManage ? listPendingInvitations(context) : [],
  ]);
  return (
    <TeamBoard
      organizationId={context.organizationId}
      people={people}
      invitations={invitations}
      canManage={canManage}
    />
  );
}
