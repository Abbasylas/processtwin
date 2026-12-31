"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Activity,
  Bell,
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
  Folder,
  GitBranch,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  Zap,
  FileChartColumn,
  Building2,
} from "lucide-react";
import { viewHref, viewNames, views, type View } from "@/lib/navigation";
import {
  defaultConfig,
  type Project,
} from "@/lib/model";
import { useRepository } from "@/lib/repository";
import { dispatchSimulationCompleted } from "@/lib/operations";
import { runInWorker } from "@/lib/run-worker";
import { Brand, Dialog, Field } from "./patterns";
import { Button } from "./ui/button";
import { ProjectForm } from "./project-form";
import { Overview } from "./overview";
import { Projects } from "./projects";
import { ProjectEditor } from "./project-editor";
import { DataViews } from "./views";
const icons = [
  LayoutDashboard,
  Folder,
  Activity,
  GitBranch,
  Zap,
  FileChartColumn,
  Activity,
  Users,
  Settings,
  BookOpen,
];
export function Workspace({ initialView }: { initialView: View }) {
  const repo = useRepository();
  const { theme, setTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState<"project" | "run" | "search" | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [bells, setBells] = useState(false);
  useEffect(() => {
    const unsubscribe = useRepository.persist.onFinishHydration(() =>
      setReady(true),
    );
    setReady(useRepository.persist.hasHydrated());
    const storageWarning = () =>
      setNotice(
        "Browser storage is unavailable. Keep this tab open to retain unsaved workspace changes.",
      );
    window.addEventListener("processtwin-storage-unavailable", storageWarning);
    return () => {
      unsubscribe();
      window.removeEventListener(
        "processtwin-storage-unavailable",
        storageWarning,
      );
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setModal("search");
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const project = repo.projects.find((p) => p.id === selected);
  async function run(
    id: string,
    minutes: number,
    interval: number,
    seed: number,
  ) {
    const p = repo.projects.find((p) => p.id === id);
    if (!p) return;
    setBusy(true);
    try {
      const result = await runInWorker(
        p,
        { ...defaultConfig, minutes, interval, seed },
        p.name + " simulation",
      );
      repo.save("runs", result);
      await dispatchSimulationCompleted(result);
      setModal(null);
      setNotice("Simulation completed. Results are available in Simulations.");
    } catch (e) {
      setNotice(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="shell">
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <Link href="/" className="side-brand">
          <Brand />
        </Link>
        <div className="workspace-picker">
          <Link href="/settings" className="org-button">
            <span className="org-icon">
              <Building2 size={17} />
            </span>
            <span className="org-copy">
              <strong>
                {ready ? repo.account.organization : "Acme Operations"}
              </strong>
              <small>Demo workspace</small>
            </span>
            <ChevronsUpDown size={13} />
          </Link>
        </div>
        <nav>
          {[views.slice(0, 7), views.slice(7, 9)].map((group, i) => (
            <div className="nav-section" key={i}>
              <div className="nav-label">
                {i ? "WORKSPACE" : "WORKSPACE OVERVIEW"}
              </div>
              {group.map((view) => {
                const Icon = icons[views.indexOf(view)];
                return (
                  <Link
                    className={
                      "nav-link " + (view === initialView ? "current" : "")
                    }
                    href={viewHref(view)}
                    key={view}
                  >
                    <Icon size={17} />
                    {viewNames[view]}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="side-bottom">
          <Link className="nav-link help-link" href="/docs">
            <BookOpen size={17} />
            Help & documentation
          </Link>
          <div className="profile">
            <Link className="profile-button" href="/settings">
              <span className="avatar">AM</span>
              <span className="profile-copy">
                <strong>{ready ? repo.account.name : "Alex Morgan"}</strong>
                <small>Workspace owner</small>
              </span>
              <ChevronsUpDown size={13} />
            </Link>
          </div>
        </div>
      </aside>
      <div>
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              className="menu-toggle"
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <Menu size={18} />
            </Button>
            <span>Workspace</span>
            <ChevronRight size={13} className="breadcrumb-arrow" />
            <strong>{viewNames[initialView]}</strong>
          </div>
          <div className="top-actions">
            <Button
              variant="outline"
              className="search-button"
              onClick={() => setModal("search")}
            >
              <Search size={15} />
              <span>Search workspace</span>
              <kbd>⌘ K</kbd>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Sun size={17} />
            </Button>
            <div className="notification-wrap">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                onClick={() => {
                  setBells(!bells);
                  repo.readNotices();
                }}
              >
                <Bell size={18} />
              </Button>
              {bells && (
                <div className="popover notification-menu">
                  <h3>Notifications</h3>
                  {repo.notices.map((n) => (
                    <p key={n.id}>{n.text}</p>
                  ))}
                </div>
              )}
            </div>
            <Button className="top-new" onClick={() => setModal("project")}>
              <Plus size={16} />
              New project
            </Button>
          </div>
        </header>
        <main id="main-content" className="content">
          {!ready ? (
            <p>Loading workspace…</p>
          ) : project ? (
            <ProjectEditor
              project={project}
              close={() => setSelected(null)}
              notify={setNotice}
            />
          ) : initialView === "overview" ? (
            <Overview
              createProject={() => setModal("project")}
              startRun={() => setModal("run")}
              openProject={setSelected}
              openRun={() => location.assign("/simulations")}
            />
          ) : initialView === "projects" ? (
            <Projects create={() => setModal("project")} open={setSelected} />
          ) : (
            <DataViews
              view={initialView}
              notify={setNotice}
              startRun={() => setModal("run")}
            />
          )}
        </main>
      </div>
      {modal && (
        <Dialog
          title={
            modal === "project"
              ? "Create a project"
              : modal === "run"
                ? "Run simulation"
                : "Search workspace"
          }
          close={() => setModal(null)}
        >
          {modal === "project" ? (
            <ProjectForm
              submit={(p) => {
                repo.save("projects", p);
                setSelected(p.id);
                setModal(null);
              }}
            />
          ) : modal === "run" ? (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run(
                  String(f.get("project")),
                  Number(f.get("minutes")),
                  Number(f.get("interval")),
                  Number(f.get("seed")),
                );
              }}
            >
              <Field label="Project">
                <select name="project">
                  {repo.projects.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Duration in minutes">
                <input
                  type="number"
                  name="minutes"
                  defaultValue={480}
                  min={1}
                  max={10080}
                  required
                />
              </Field>
              <Field label="Arrival interval in minutes">
                <input
                  type="number"
                  name="interval"
                  defaultValue={3}
                  min={0.25}
                  step={0.25}
                  required
                />
              </Field>
              <Field label="Random seed">
                <input
                  name="seed"
                  type="number"
                  step={1}
                  required
                  defaultValue={42}
                />
              </Field>
              <Button disabled={busy || !repo.projects.length}>
                {busy ? "Simulating…" : "Run simulation"}
              </Button>
            </form>
          ) : (
            <SearchResults
              projects={repo.projects}
              select={(id) => {
                setSelected(id);
                setModal(null);
              }}
            />
          )}
        </Dialog>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  );
}
function SearchResults({
  projects,
  select,
}: {
  projects: Project[];
  select: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  return (
    <>
      <input
        autoFocus
        className="input"
        aria-label="Search"
        placeholder="Search projects and pages…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="search-results">
        {projects
          .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
          .map((p) => (
            <button key={p.id} onClick={() => select(p.id)}>
              <Folder size={16} />
              {p.name}
            </button>
          ))}
        {views
          .filter((v) => viewNames[v].toLowerCase().includes(q.toLowerCase()))
          .map((v) => (
            <Link href={viewHref(v)} key={v}>
              {viewNames[v]}
            </Link>
          ))}
      </div>
    </>
  );
}
