import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

export const roles = ["owner", "editor", "viewer"] as const;
export type Role = (typeof roles)[number];
export const roleNames: Record<Role, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

export type Permission = "read" | "write" | "manage";
const granted: Record<Role, Permission[]> = {
  owner: ["read", "write", "manage"],
  editor: ["read", "write"],
  viewer: ["read"],
};
export const can = (role: Role, permission: Permission) =>
  granted[role].includes(permission);
/** Unknown role names get the least access. */
export const toRole = (value: string): Role =>
  roles.find((role) => role === value) ?? "viewer";

// Better Auth uses these to guard its own team endpoints.
export const accessControl = createAccessControl(defaultStatements);
export const organizationRoles = {
  owner: accessControl.newRole({
    organization: ["update"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
  }),
  editor: accessControl.newRole({ organization: [] }),
  viewer: accessControl.newRole({ organization: [] }),
};
