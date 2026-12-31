import { RunHistory } from "@/components/run-history";
import { listRuns } from "@/lib/data/runs";
import { loadProject } from "@/lib/project-page";

export default async function RunsPage({
  params,
}: PageProps<"/projects/[id]/runs">) {
  const { project, context } = await loadProject((await params).id);
  return <RunHistory runs={await listRuns(context, project.id)} />;
}
