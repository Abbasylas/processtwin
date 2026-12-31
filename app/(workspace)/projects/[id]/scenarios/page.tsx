import { ScenarioBoard } from "@/components/scenario-board";
import { listRuns } from "@/lib/data/runs";
import { listReports } from "@/lib/data/reports";
import { listScenarios } from "@/lib/data/scenarios";
import { loadProject } from "@/lib/project-page";
import { comparisonVerdict } from "@/lib/verdict";

export default async function ScenariosPage({
  params,
}: PageProps<"/projects/[id]/scenarios">) {
  const { project, context, canEdit } = await loadProject((await params).id);
  const [scenarios, runs, reports] = await Promise.all([
    listScenarios(context, project.id),
    listRuns(context, project.id),
    listReports(context, project.id),
  ]);
  const used = new Set(scenarios.map((scenario) => scenario.runId));
  const latest = reports.find((report) => report.comparison);
  const current = latest?.comparison?.scenarios.every((option) =>
    scenarios.some(
      (scenario) =>
        scenario.id === option.scenarioId && scenario.runId === option.runId,
    ),
  );
  return (
    <ScenarioBoard
      project={{
        id: project.id,
        resources: project.resources,
        question: project.demo?.question,
      }}
      scenarios={scenarios}
      runs={runs.filter((run) => used.has(run.id))}
      answer={
        latest?.comparison && current
          ? {
              text: comparisonVerdict(latest.comparison),
              reportId: latest.id,
              outdated: project.updated > latest.created,
            }
          : undefined
      }
      canEdit={canEdit}
    />
  );
}
