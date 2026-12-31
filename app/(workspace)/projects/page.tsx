import type { Metadata } from "next";
import Link from "next/link";
import { ProjectList } from "@/components/project-list";
import { listProjects } from "@/lib/data/projects";
import { listRecentRuns } from "@/lib/data/runs";
import { shortDate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Projects" };
export default async function ProjectsPage() {
  const { context } = await requireWorkspace();
  const [projects, runs] = await Promise.all([
    listProjects(context),
    listRecentRuns(context),
  ]);
  return (
    <>
      <ProjectList projects={projects} canEdit={can(context.role, "write")} />
      {!!runs.length && (
        <section className="section-gap">
          <h2>Latest runs</h2>
          <ul className="activity-list">
            {runs.map((run) => (
              <li key={run.id} className="activity-item">
                <Link href={"/projects/" + run.projectId + "/runs/" + run.id}>
                  {run.name}
                </Link>
                <span className="muted">
                  {run.completed} completed, {run.averageWait.toFixed(1)} min
                  average wait
                </span>
                <time dateTime={run.created}>{shortDate(run.created)}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
