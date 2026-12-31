"use client";
import { DemoOverview } from "./demo-study";
import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Box,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Clock3,
  GitBranch,
  Layers3,
  Package,
  Play,
  Plus,
  Truck,
  Utensils,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { type Project } from "@/lib/model";
import { shortDate, useRepository } from "@/lib/repository";
import { Button } from "./ui/button";
import { Empty, PageTitle, Status } from "./patterns";

export function ProjectIcon({ project }: { project: Project }) {
  const Icon =
    project.industry === "Warehousing"
      ? Package
      : project.industry === "Restaurants"
        ? Utensils
        : project.industry === "Logistics"
          ? Truck
          : Box;
  return (
    <span className={"tile " + project.color}>
      <Icon size={18} strokeWidth={1.8} />
    </span>
  );
}

export function ProcessArt() {
  return (
    <div className="process-art" aria-hidden="true">
      <div className="art-grid" />
      <div className="art-route r1" />
      <div className="art-route r2" />
      <div className="art-route r3" />
      <div className="art-route r4" />
      <span className="art-node art-start">
        <Package size={19} />
        <span>Input</span>
      </span>
      <span className="art-node art-core">
        <GitBranch size={23} />
        <span>Process</span>
      </span>
      <span className="art-node art-top">
        <Activity size={16} />
      </span>
      <span className="art-node art-end">
        <CircleCheck size={18} />
        <span>Output</span>
      </span>
      <i className="art-dot d1" />
      <i className="art-dot d2" />
      <i className="art-dot d3" />
    </div>
  );
}

export function Overview({
  createProject,
  startRun,
  openProject,
  openRun,
}: {
  createProject: () => void;
  startRun: () => void;
  openProject: (id: string) => void;
  openRun: (id: string) => void;
}) {
  const { projects, runs, automations, executions, account } = useRepository();
  const [range, setRange] = useState(14);
  const [chartMetric, setChartMetric] = useState<"runs" | "entities">("runs");
  const latest = runs.reduce(
    (date, run) => Math.max(date, Date.parse(run.created)),
    Date.UTC(2025, 4, 23),
  );
  const anchor = Math.floor(latest / 864e5) * 864e5;
  const chart = Array.from({ length: range }, (_, i) => {
    const day = anchor - (range - 1 - i) * 864e5;
    const matches = runs.filter((run) => {
      const time = Date.parse(run.created);
      return time >= day && time < day + 864e5;
    });
    return {
      day: shortDate(new Date(day).toISOString()),
      runs: matches.length,
      entities: matches.reduce((sum, run) => sum + run.completed, 0),
    };
  });
  const inRange = runs.filter(
    (run) => Date.parse(run.created) >= anchor - (range - 1) * 864e5,
  );
  const meanWait =
    inRange.reduce((sum, run) => sum + run.averageWait, 0) /
    Math.max(1, inRange.length);
  const activity = [
    ...runs.slice(0, 6).map((run) => ({
      id: run.id,
      kind: "run" as const,
      label: "Simulation completed",
      name: run.name,
      date: run.created,
    })),
    ...executions.slice(0, 6).map((run) => ({
      id: run.id,
      kind: "automation" as const,
      label:
        run.status === "Completed"
          ? "Automation executed"
          : "Automation failed",
      name: run.name,
      date: run.created,
    })),
    ...projects.slice(0, 6).map((project) => ({
      id: project.id,
      kind: "project" as const,
      label: "Project updated",
      name: project.name,
      date: project.updated,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  const metrics = [
    {
      label: "Total projects",
      value: projects.length,
      icon: Layers3,
      color: "lavender",
      detail:
        projects.filter((project) => project.status === "Active").length +
        " active projects",
      direction: false,
    },
    {
      label: "Simulation runs",
      value: inRange.length,
      icon: Activity,
      color: "blue",
      detail: "In selected period",
      direction: false,
    },
    {
      label: "Active automations",
      value: automations.filter((item) => item.enabled).length,
      icon: Zap,
      color: "peach",
      detail: "Across all projects",
      direction: false,
    },
    {
      label: "Avg. wait time",
      value: meanWait.toFixed(1) + " min",
      icon: Clock3,
      color: "mint",
      detail: "Across simulation runs",
      direction: false,
    },
  ];
  const maxRuns = Math.max(4, ...chart.map((day) => day.runs));
  return (
    <>
      <PageTitle
        title={
          "Good to see you, " + (account.name.split(" ")[0] || "there") + "."
        }
        description="Here’s what’s happening across your operations workspace."
      >
        <div className="select-button">
          <CalendarDays size={16} />
          <select
            aria-label="Dashboard date range"
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
          <ChevronDown size={13} />
        </div>
      </PageTitle>
      <section className="hero" aria-label="Get started">
        <div className="hero-text">
          <span className="hero-kicker">
            <GitBranch size={13} /> OPERATIONS WORKSPACE
          </span>
          <h2>Model it. Run it. Improve it.</h2>
          <p>
            Build a digital twin of your operations and test decisions
            <br className="desktop-break" /> before making changes in the real
            world.
          </p>
          <div className="hero-actions">
            <Button onClick={createProject}>
              <Plus size={17} /> New project
            </Button>
            <Button variant="outline" onClick={startRun}>
              <Play size={15} /> Run simulation
            </Button>
          </div>
        </div>
        <ProcessArt />
      </section>
      <DemoOverview />
      <section className="metrics" aria-label="Workspace metrics">
        {metrics.map(({ label, value, icon: Icon, color, detail }) => (
          <article className="metric panel" key={label}>
            <div className="metric-top">
              <span className={"tile " + color}>
                <Icon size={17} />
              </span>
              <span>{label}</span>
            </div>
            <strong>{value}</strong>
            <div className="metric-foot">{detail}</div>
          </article>
        ))}
      </section>
      <div className="overview-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h2>Simulation activity</h2>
              <p>Run volume across your workspace</p>
            </div>
            <div className="select-button compact">
              <select
                aria-label="Chart metric"
                value={chartMetric}
                onChange={(e) =>
                  setChartMetric(e.target.value as "runs" | "entities")
                }
              >
                <option value="runs">Runs</option>
                <option value="entities">Entities</option>
              </select>
              <ChevronDown size={12} />
            </div>
          </div>
          <div
            className="chart-wrap"
            role="img"
            aria-label={chart
              .map((day) => day.day + ": " + day[chartMetric])
              .join(", ")}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={chart}
                margin={{ top: 8, right: 10, left: -28, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7251e9" stopOpacity={0.24} />
                    <stop
                      offset="98%"
                      stopColor="#7251e9"
                      stopOpacity={0.025}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--line)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={9}
                  interval={range > 14 ? 5 : 2}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  domain={chartMetric === "runs" ? [0, maxRuns] : [0, "auto"]}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    borderColor: "var(--line)",
                    borderRadius: 9,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  name={
                    chartMetric === "runs"
                      ? "Simulation runs"
                      : "Completed entities"
                  }
                  stroke="#7251e9"
                  strokeWidth={2.5}
                  fill="url(#chartFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel activity-panel">
          <div className="panel-head">
            <div>
              <h2>Recent activity</h2>
              <p>Latest updates in your workspace</p>
            </div>
            <Activity className="muted" size={17} />
          </div>
          {activity.length ? (
            <div className="activity-list">
              {activity.map((item) => {
                const Icon =
                  item.kind === "run"
                    ? CircleCheck
                    : item.kind === "project"
                      ? Layers3
                      : Zap;
                const color =
                  item.kind === "run"
                    ? "mint"
                    : item.kind === "project"
                      ? "lavender"
                      : "peach";
                const content = (
                  <>
                    <span className={"tile " + color}>
                      <Icon size={15} />
                    </span>
                    <span className="activity-copy">
                      <strong>{item.label}</strong>
                      <span>{item.name}</span>
                    </span>
                    <time dateTime={item.date}>{shortDate(item.date)}</time>
                  </>
                );
                return item.kind === "automation" ? (
                  <Link
                    className="activity-item"
                    href="/automations"
                    key={item.id}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    className="activity-item"
                    key={item.id}
                    onClick={() =>
                      item.kind === "run"
                        ? openRun(item.id)
                        : openProject(item.id)
                    }
                  >
                    {content}
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty
              title="No activity yet"
              text="New projects and runs will appear here."
            />
          )}
        </section>
      </div>
      <section className="panel projects-preview">
        <div className="panel-head">
          <div>
            <h2>Recent projects</h2>
            <p>Pick up where you left off</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/projects">
              View all projects <ArrowRight size={14} />
            </Link>
          </Button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Project name</th>
                <th>Industry</th>
                <th>Status</th>
                <th>Last updated</th>
                <th>
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {[...projects]
                .sort((a, b) => b.updated.localeCompare(a.updated))
                .slice(0, 3)
                .map((project) => (
                  <tr key={project.id}>
                    <td>
                      <button
                        className="project-name"
                        onClick={() => openProject(project.id)}
                      >
                        <ProjectIcon project={project} />
                        <strong>{project.name}</strong>
                      </button>
                    </td>
                    <td>{project.industry}</td>
                    <td>
                      <Status>{project.status}</Status>
                    </td>
                    <td>{shortDate(project.updated)}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={"Open " + project.name}
                        onClick={() => openProject(project.id)}
                      >
                        <ArrowUpRight size={16} />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
