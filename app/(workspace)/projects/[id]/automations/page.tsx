import { AutomationBoard } from "@/components/automation-board";
import { listAutomations, listExecutions } from "@/lib/data/automations";
import { loadProject } from "@/lib/project-page";

export default async function AutomationsPage({
  params,
}: PageProps<"/projects/[id]/automations">) {
  const { project, context, canEdit } = await loadProject((await params).id);
  const [automations, executions] = await Promise.all([
    listAutomations(context, project.id),
    listExecutions(context, project.id),
  ]);
  return (
    <AutomationBoard
      projectId={project.id}
      automations={automations}
      executions={executions}
      canEdit={canEdit}
    />
  );
}
