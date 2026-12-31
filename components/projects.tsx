"use client";
import { useState } from "react";
import { Copy, Plus, Search, Trash2 } from "lucide-react";
import { uid } from "@/lib/model";
import { useRepository, shortDate } from "@/lib/repository";
import { TaskGuide } from "./task-guide";
import { DemoStudy } from "./demo-study";
import { ProjectIcon } from "./overview";
import { Button } from "./ui/button";
import { Dialog, Empty, PageTitle, Status } from "./patterns";

export function Projects({
  create,
  open,
}: {
  create: () => void;
  open: (id: string) => void;
}) {
  const repository = useRepository();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [deleting, setDeleting] = useState<string>();
  const projects = repository.projects.filter(
    (project) =>
      project.name.toLowerCase().includes(query.toLowerCase()) &&
      (status === "All" || project.status === status),
  );
  return (
    <>
      <PageTitle
        title="Projects"
        description="Build and improve digital twins of your business operations."
      >
        <Button onClick={create}>
          <Plus size={16} />
          New project
        </Button>
      </PageTitle>
      <TaskGuide
        title="How to create your first working project"
        introduction="A project is the process you want to test, such as fulfilling an order or serving a customer. Build the process here, run it in Simulations, then compare alternatives in Scenarios."
        steps={[
          {
            title: "Create a project from a template",
            text: "Click New project, enter a name, and choose your industry. The template provides an arrival, a queue, processing activities, resources, and an exit so you can start with a connected model.",
          },
          {
            title: "Open the process editor",
            text: "Click Open process editor on a project card. Select an activity to change its processing time and assigned resource. Use the Resources tab to set team or machine capacity and hourly costs.",
          },
          {
            title: "Check the route and save",
            text: "Every arrival needs a connected route to an exit. Click Save project to mark the project Active. Edits are stored automatically in this browser, and Draft projects can also be simulated.",
          },
          {
            title: "Run a baseline experiment",
            text: "Open Simulations from the sidebar and click Run simulation. Select your project, keep the default settings for your first run, and review the completed entities, waiting time, utilization, and cost.",
          },
        ]}
        example={
          <p>
            Choose Warehousing and call the project Warehouse baseline. Keep its
            initial process and two-person fulfillment team, save it, and run it
            for 480 minutes with an arrival every 3 minutes and seed 42.
          </p>
        }
        troubleshooting="If a project seems missing, clear the search box and set the status filter to All. If you have no projects, create one before using Simulations or Scenarios. Use Duplicate to preserve a model before making a larger change."
      />
      <div className="panel-head">
        <div className="inline-actions">
          <Search size={17} />
          <input
            className="input"
            aria-label="Search projects"
            placeholder="Find a project…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          className="input"
          style={{ width: 140 }}
          aria-label="Project status filter"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option>All</option>
          <option>Active</option>
          <option>Draft</option>
        </select>
      </div>
      <div className="grid-cards">
        {projects.map((project) => (
          <article className="panel project-card" key={project.id}>
            <div className="card-top">
              <ProjectIcon project={project} />
              <Status>{project.status}</Status>
            </div>
            <h2>
              <button onClick={() => open(project.id)}>{project.name}</button>
            </h2>
            <p>{project.description}</p>
            {project.demo && <DemoStudy project={project} compact />}
            <div className="card-footer">
              <span>
                {project.industry} · {shortDate(project.updated)}
              </span>
              <div className="inline-actions">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Duplicate " + project.name}
                  onClick={() => {
                    const copy = structuredClone(project);
                    repository.save("projects", {
                      ...copy,
                      id: uid(),
                      name: copy.name + " copy",
                      status: "Draft",
                      updated: new Date().toISOString(),
                    });
                  }}
                >
                  <Copy size={15} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Delete " + project.name}
                  onClick={() => setDeleting(project.id)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
            <Button variant="outline" onClick={() => open(project.id)}>
              Open process editor
            </Button>
          </article>
        ))}
      </div>
      {!projects.length && (
        <Empty
          title="No projects found"
          text="Create a project or adjust your filters."
        />
      )}
      {deleting && (
        <Dialog
          title="Delete this project?"
          description="This removes the project and its saved runs, scenarios, reports, and automations from this browser."
          close={() => setDeleting(undefined)}
        >
          <div className="form-actions">
            <Button variant="outline" onClick={() => setDeleting(undefined)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                repository.removeProject(deleting);
                setDeleting(undefined);
              }}
            >
              Delete project
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
