"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Play } from "lucide-react";
import { toast } from "sonner";
import { useAction } from "@/hooks/use-action";
import { flushPendingSaves } from "@/hooks/use-autosave";
import { runProjectAction } from "@/lib/actions";
import type { RunConfig } from "@/lib/model";
import { Dialog, Field } from "./patterns";
import { Button } from "./ui/button";

const tabs = [
  ["", "Process"],
  ["/runs", "Runs"],
  ["/scenarios", "Scenarios"],
  ["/reports", "Reports"],
  ["/automations", "Automations"],
] as const;

export function ProjectHeader({
  project,
  shift,
  canEdit,
}: {
  project: { id: string; name: string };
  /** The project’s normal shift, offered as the starting point. */
  shift: RunConfig;
  canEdit: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { busy, run } = useAction();
  const [starting, setStarting] = useState(false);
  const base = "/projects/" + project.id;
  return (
    <header className="project-header">
      <div className="page-title">
        <h1>{project.name}</h1>
        {canEdit && (
          <Button onClick={() => setStarting(true)}>
            <Play size={15} />
            Run simulation
          </Button>
        )}
      </div>
      <nav className="tabs" aria-label="Project">
        {tabs.map(([path, label]) => {
          const current = path
            ? pathname.startsWith(base + path)
            : pathname === base;
          return (
            <Link
              key={label}
              href={base + path}
              className={"tab " + (current ? "active" : "")}
              aria-current={current ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      {starting && (
        <Dialog
          title="Run simulation"
          description="Tests the process as it is now."
          close={() => setStarting(false)}
        >
          <form
            className="form"
            onSubmit={async (event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              if (!(await flushPendingSaves())) {
                toast.error("Your last edit is not saved yet.");
                return;
              }
              void run(
                () =>
                  runProjectAction({
                    projectId: project.id,
                    minutes: Number(values.get("minutes")),
                    interval: Number(values.get("interval")),
                    seed: Number(values.get("seed")),
                  }),
                (id) => {
                  setStarting(false);
                  router.push(base + "/runs/" + id);
                },
              );
            }}
          >
            <Field label="Length of the shift, in minutes">
              <input
                type="number"
                name="minutes"
                defaultValue={shift.minutes}
                min={1}
                max={10080}
                required
              />
            </Field>
            <Field label="Minutes between arrivals, on average">
              <input
                type="number"
                name="interval"
                defaultValue={shift.interval}
                min={0.25}
                step="any"
                required
              />
            </Field>
            <Field label="Random seed (same number, same result)">
              <input
                name="seed"
                type="number"
                step={1}
                defaultValue={shift.seed}
                required
              />
            </Field>
            <Button disabled={busy}>
              {busy ? "Running…" : "Run simulation"}
            </Button>
          </form>
        </Dialog>
      )}
    </header>
  );
}
