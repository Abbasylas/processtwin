import { ScenarioBoard } from "@/components/scenario-board";
import { listRuns } from "@/lib/data/runs";
import { listScenarios } from "@/lib/data/scenarios";
import { loadProject } from "@/lib/project-page";

export default async function ScenariosPage({
  params,
}: PageProps<"/projects/[id]/scenarios">) {
  const { project, context, canEdit } = await loadProject((await params).id);
  const [scenarios, runs] = await Promise.all([
    listScenarios(context, project.id),
    listRuns(context, project.id),
  ]);
  const used = new Set(scenarios.map((scenario) => scenario.runId));
  return (
    <ScenarioBoard
      project={{
        id: project.id,
        resources: project.resources,
        question: project.demo?.question,
      }}
      scenarios={scenarios}
      runs={runs.filter((run) => used.has(run.id))}
      canEdit={canEdit}
    />
  );
}
