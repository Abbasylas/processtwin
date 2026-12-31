import { notFound } from "next/navigation";
import { ComparisonReport } from "@/components/comparison-report";
import { RunReport } from "@/components/run-report";
import { getReport } from "@/lib/data/reports";
import { getRun } from "@/lib/data/runs";
import { loadProject } from "@/lib/project-page";

export default async function ReportPage({
  params,
}: PageProps<"/projects/[id]/reports/[reportId]">) {
  const { id, reportId } = await params;
  const { project, context, workspace } = await loadProject(id);
  const report = await getReport(context, reportId);
  if (!report || report.projectId !== project.id) notFound();
  if (report.comparison)
    return <ComparisonReport report={report} organization={workspace.name} />;
  const run = await getRun(context, report.runId);
  if (!run) notFound();
  return <RunReport report={report} run={run} organization={workspace.name} />;
}
