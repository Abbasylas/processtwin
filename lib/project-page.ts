import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getProject } from "./data/projects";
import { can } from "./permissions";
import { requireWorkspace } from "./session";

/** Loads the project a page belongs to, or shows "not found". */
export const loadProject = cache(async (id: string) => {
  const session = await requireWorkspace();
  const project = await getProject(session.context, id);
  if (!project) notFound();
  return {
    ...session,
    project,
    canEdit: can(session.context.role, "write"),
  };
});
