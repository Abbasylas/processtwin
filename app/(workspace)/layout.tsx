import { AppShell } from "@/components/app-shell";
import { listNotices } from "@/lib/data/notices";
import { listProjects } from "@/lib/data/projects";
import { requireWorkspace } from "@/lib/session";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, workspace, memberships, context } = await requireWorkspace();
  const [projects, notices] = await Promise.all([
    listProjects(context),
    listNotices(context),
  ]);
  return (
    <AppShell
      person={{ name: user.name, email: user.email }}
      workspace={workspace}
      memberships={memberships}
      projects={projects.map(({ id, name }) => ({ id, name }))}
      notices={notices}
    >
      {children}
    </AppShell>
  );
}
