import { notFound } from "next/navigation";
import { RunDetail } from "@/components/run-detail";
import { getRun } from "@/lib/data/runs";
import { loadProject } from "@/lib/project-page";

export default async function RunPage({
  params,
}: PageProps<"/projects/[id]/runs/[runId]">) {
  const { id, runId } = await params;
  const { project, context, canEdit } = await loadProject(id);
  const run = await getRun(context, runId);
  if (!run || run.projectId !== project.id) notFound();
  return (
    <RunDetail
      key={run.id}
      run={run}
      resources={project.resources}
      canEdit={canEdit}
    />
  );
}
