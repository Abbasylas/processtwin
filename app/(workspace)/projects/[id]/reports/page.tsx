import { ReportList } from "@/components/report-list";
import { listReports } from "@/lib/data/reports";
import { loadProject } from "@/lib/project-page";

export default async function ReportsPage({
  params,
}: PageProps<"/projects/[id]/reports">) {
  const { project, context, canEdit } = await loadProject((await params).id);
  return (
    <ReportList
      projectId={project.id}
      reports={await listReports(context, project.id)}
      canEdit={canEdit}
    />
  );
}
