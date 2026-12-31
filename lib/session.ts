import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import type { WorkspaceContext } from "./data/context";
import { ensureWorkspace, listMemberships } from "./data/workspaces";

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

export const requireUser = cache(async () => {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session;
});

/** The signed-in person and their current workspace, or a redirect. */
export const requireWorkspace = cache(async () => {
  const { user, session } = await requireUser();
  let memberships = await listMemberships(user.id);
  if (!memberships.length) {
    await ensureWorkspace(user);
    memberships = await listMemberships(user.id);
  }
  const current =
    memberships.find((item) => item.id === session.activeOrganizationId) ??
    memberships[0];
  if (!current) throw new Error("No workspace could be opened.");
  const context: WorkspaceContext = {
    organizationId: current.id,
    userId: user.id,
    role: current.role,
  };
  return { user, workspace: current, memberships, context };
});
