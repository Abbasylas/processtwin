import { can, type Permission, type Role } from "../permissions";

/** Who is asking, and in which workspace. Every query is scoped by this. */
export type WorkspaceContext = {
  organizationId: string;
  userId: string;
  role: Role;
};

/** An error whose message is safe and useful to show to the person. */
export class UserError extends Error {}

export function assertCan(context: WorkspaceContext, permission: Permission) {
  if (!can(context.role, permission))
    throw new UserError(
      permission === "manage"
        ? "Only the workspace owner can do this."
        : "You have view-only access. Ask the workspace owner for the Editor role.",
    );
}

export const notFound = (thing: string) =>
  new UserError("This " + thing + " no longer exists.");
export const conflict = () =>
  new UserError("Someone else changed this. Reload to see their version.");
