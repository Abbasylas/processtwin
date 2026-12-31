import { LocalDate } from "@/components/patterns";
import type { Metadata } from "next";
import Link from "next/link";
import { ProjectList } from "@/components/project-list";
import { listProjects } from "@/lib/data/projects";
import { listRecentRuns } from "@/lib/data/runs";
import { can } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Projects" };
export default async function ProjectsPage() {
  const { context } = await requireWorkspace();
  const [projects, runs] = await Promise.all([
    listProjects(context),
    listRecentRuns(context),
  ]);
  const names = new Map(projects.map((item) => [item.id, item.name]));
  return (
    <>
      <ProjectList projects={projects} canEdit={can(context.role, "write")} />
      {!!runs.length && (
        <section className="section-gap">
          <h2>Latest runs</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Project</th>
                  <th>Completed</th>
                  <th>Average wait</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id}>
                    <td>
                      <Link
                        href={"/projects/" + run.projectId + "/runs/" + run.id}
                      >
                        {run.name}
                      </Link>
                    </td>
                    <td>{names.get(run.projectId)}</td>
                    <td>{run.completed}</td>
                    <td>{run.averageWait.toFixed(1)} min</td>
                    <td><LocalDate value={run.created} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
