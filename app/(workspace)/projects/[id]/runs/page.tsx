import { RunHistory } from "@/components/run-history";
import { WaitTrend } from "@/components/wait-trend";
import { listRuns } from "@/lib/data/runs";
import { settingsOf } from "@/lib/settings";
import { loadProject } from "@/lib/project-page";

export default async function RunsPage({
  params,
}: PageProps<"/projects/[id]/runs">) {
  const { project, context } = await loadProject((await params).id);
  const runs = await listRuns(context, project.id);
  return (
    <>
      {runs.length > 1 && <WaitTrend runs={runs} />}
      <RunHistory currency={settingsOf(project).currency} runs={runs} />
    </>
  );
}
