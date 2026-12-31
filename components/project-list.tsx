"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useAction } from "@/hooks/use-action";
import {
  createProjectAction,
  deleteProjectAction,
  duplicateProjectAction,
} from "@/lib/actions";
import type { ProjectSummary } from "@/lib/data/projects";
import { shortDate } from "@/lib/format";
import { industries, type Industry } from "@/lib/model";
import { Dialog, Empty, Field, PageTitle, Status } from "./patterns";
import { Button } from "./ui/button";

export function ProjectList({
  projects,
  canEdit,
}: {
  projects: ProjectSummary[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const { busy, run } = useAction();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<ProjectSummary>();
  const visible = projects.filter((project) =>
    (project.name + " " + project.industry)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const open = (id: string) => router.push("/projects/" + id);
  return (
    <>
      <PageTitle
        title="Projects"
        description="Each project is one process you want to understand or improve."
      >
        {canEdit && (
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} />
            New project
          </Button>
        )}
      </PageTitle>
      {projects.length > 5 && (
        <input
          className="input"
          type="search"
          aria-label="Filter projects"
          placeholder="Filter projects"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {visible.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Industry</th>
                <th>Status</th>
                <th>Updated</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((project) => (
                <tr key={project.id}>
                  <td>
                    <Link
                      className="project-name"
                      href={"/projects/" + project.id}
                    >
                      <strong>{project.name}</strong>
                    </Link>
                    <p className="muted">{project.description}</p>
                  </td>
                  <td>{project.industry}</td>
                  <td>
                    <Status>{project.status}</Status>
                  </td>
                  <td>{shortDate(project.updated)}</td>
                  <td>
                    {canEdit && (
                      <div className="inline-actions">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={busy}
                          aria-label={"Duplicate " + project.name}
                          onClick={() =>
                            void run(
                              () => duplicateProjectAction(project.id),
                              open,
                            )
                          }
                        >
                          <Copy size={15} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={"Delete " + project.name}
                          onClick={() => setDeleting(project)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title={projects.length ? "No project matches" : "No projects yet"}
          text={
            projects.length
              ? "Try a different name or industry."
              : "Start from an industry template and adjust it to your process."
          }
        />
      )}
      {creating && (
        <Dialog title="New project" close={() => setCreating(false)}>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              void run(
                () =>
                  createProjectAction({
                    name: String(values.get("name")),
                    industry: values.get("industry") as Industry,
                    description: String(values.get("description")),
                  }),
                open,
              );
            }}
          >
            <Field label="Name">
              <input name="name" required minLength={2} maxLength={120} />
            </Field>
            <Field label="Start from a template">
              <select name="industry">
                {industries.map((industry) => (
                  <option key={industry}>{industry}</option>
                ))}
              </select>
            </Field>
            <Field label="Description (optional)">
              <textarea name="description" maxLength={500} />
            </Field>
            <Button disabled={busy}>
              {busy ? "Creating…" : "Create project"}
            </Button>
          </form>
        </Dialog>
      )}
      {deleting && (
        <Dialog
          title={"Delete " + deleting.name + "?"}
          description="Its runs, scenarios, reports and automations are deleted too. This cannot be undone."
          close={() => setDeleting(undefined)}
        >
          <div className="form-actions">
            <Button variant="outline" onClick={() => setDeleting(undefined)}>
              Keep project
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() =>
                void run(
                  () => deleteProjectAction(deleting.id),
                  () => setDeleting(undefined),
                )
              }
            >
              Delete project
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
