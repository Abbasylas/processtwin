"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { Pause, Play, Download, ArrowUpDown } from "lucide-react";
import { useRepository, money, downloadRun, shortDate } from "@/lib/repository";
import { uid, type Run } from "@/lib/model";
import { TaskGuide } from "./task-guide";
import { PlaybackGraph } from "./playback-graph";
import { Button } from "./ui/button";
import { Empty, PageTitle } from "./patterns";

export function RunResults({
  startRun,
  notify,
}: {
  startRun: () => void;
  notify: (text: string) => void;
}) {
  const repository = useRepository();
  const [selected, setSelected] = useState(() => {
    const requested =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("run")
        : null;
    return repository.runs.some((run) => run.id === requested)
      ? requested!
      : repository.runs[0]?.id;
  });
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filter, setFilter] = useState("");
  const run = repository.runs.find((item) => item.id === selected);
  useEffect(() => {
    if (!playing || !run) return;
    const timer = window.setInterval(() => {
      setFrame((current) => {
        if (current >= run.frames.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [playing, run]);
  const columns = useMemo<ColumnDef<Run>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Simulation",
        cell: ({ row }) => (
          <button
            className="text-left font-semibold"
            onClick={() => {
              setSelected(row.original.id);
              setFrame(0);
              setPlaying(false);
            }}
          >
            {row.original.name}
          </button>
        ),
      },
      {
        accessorKey: "created",
        header: "Date",
        cell: ({ row }) => shortDate(row.original.created),
      },
      { accessorKey: "completed", header: "Completed" },
      {
        accessorKey: "averageWait",
        header: "Avg. wait",
        cell: ({ row }) => row.original.averageWait.toFixed(1) + " min",
      },
      {
        accessorKey: "cost",
        header: "Cost",
        cell: ({ row }) => money(row.original.cost),
      },
      {
        id: "export",
        header: "Export",
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon"
            aria-label={"Export " + row.original.name}
            onClick={() => downloadRun(row.original)}
          >
            <Download size={15} />
          </Button>
        ),
      },
    ],
    [],
  );
  const table = useReactTable({
    data: repository.runs,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  const current = run?.frames[frame];
  return (
    <>
      <PageTitle
        title="Simulations"
        description="Explore throughput, contention, and the cost of your decisions."
      >
        <Button onClick={startRun}>
          <Play size={15} />
          Run simulation
        </Button>
      </PageTitle>
      <TaskGuide
        title="How to run and understand a simulation"
        introduction="A simulation tests your saved project under a chosen level of demand. Run a baseline first so you have something to compare with later."
        steps={[
          {
            title: "Prepare your project",
            text: "Create a project in Projects and connect its arrival through activities to an exit. Set activity processing times and assign resources where capacity should be limited. The starter templates are already connected.",
          },
          {
            title: "Choose the operating conditions",
            text: "Click Run simulation and select your project. Duration is the simulated time horizon, not how long the browser takes to calculate. Arrival interval is the average time between new entities, so a smaller number means higher demand. The random seed makes repeated runs reproducible.",
          },
          {
            title: "Run, select, and play the result",
            text: "Submit the dialog and wait for the completion message. Click the new run name in Run history to open its result. When you first open this page, the latest saved run is selected. Press Play or drag the timeline to see completed entities, active work, waiting queues, and the process state at that time. Older saved runs may have charts without node snapshots.",
          },
          {
            title: "Read the results and decide what to test next",
            text: "Completed entities measures output within the horizon. Average wait covers activities that started processing. Utilization measures how much of your available people and equipment time was busy. Cost includes busy resource time and consumed inventory. The bottleneck highlights accumulated waiting, including entities still queued at the end.",
          },
          {
            title: "Save or compare your findings",
            text: "Click Save report for a review you can export from Reports. Use Export in Run history for raw CSV data. Open Scenarios to compare staffing or demand changes while keeping the project and random seed consistent.",
          },
        ]}
        example={
          <p>
            Run a template for 480 minutes with arrival interval 3 and seed 42.
            This represents an eight-hour operating period with roughly one new
            entity every three minutes. Run the same settings again to reproduce
            the result, or reduce the arrival interval to 2 to test higher
            demand.
          </p>
        }
        troubleshooting="If Run simulation has no project to select, create one in Projects first. A route error identifies a node that needs a connection to an exit. If completion is low, inspect queues, processing times, staffing, and inventory stock. A slow activity or depleted stock can leave work unfinished when the horizon ends."
      />
      {run && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{run.name}</h2>
              <p>
                {run.config.minutes} minute horizon · Seed {run.config.seed} ·
                Bottleneck {run.bottleneck}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                repository.save("reports", {
                  id: uid(),
                  runId: run.id,
                  name: run.name + " report",
                  created: new Date().toISOString(),
                });
                notify("Report saved. Open Reports to export it.");
              }}
            >
              Save report
            </Button>
          </div>
          <div className="panel-body">
            <div className="metrics">
              {[
                ["Completed entities", run.completed],
                ["Average wait", run.averageWait.toFixed(1) + " min"],
                [
                  "Resource utilization",
                  (run.utilization * 100).toFixed(1) + "%",
                ],
                ["Operating cost", money(run.cost)],
              ].map(([label, value]) => (
                <div className="metric panel" key={label}>
                  <span className="muted">{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <div
              className="chart-wrap"
              style={{ height: 230 }}
              role="img"
              aria-label="Completed entities and waiting queue over the simulation horizon"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={run.frames}>
                  <CartesianGrid stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="minute" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--surface)",
                      borderColor: "var(--line)",
                      borderRadius: 8,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#7251e9"
                    fill="#7251e922"
                  />
                  <Area
                    type="monotone"
                    dataKey="waiting"
                    name="Waiting"
                    stroke="#dc8c37"
                    fill="#dc8c3715"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {run.graph && current?.nodes && (
              <PlaybackGraph graph={run.graph} frame={current} />
            )}
            {current?.inventory &&
              Object.keys(current.inventory).length > 0 && (
                <p className="muted">
                  Inventory remaining ·{" "}
                  {Object.entries(current.inventory)
                    .map(([id, stock]) => id + " " + stock)
                    .join(" · ")}
                </p>
              )}
            <div className="play-controls">
              <Button
                variant="outline"
                aria-label={playing ? "Pause playback" : "Play simulation"}
                onClick={() => {
                  if (frame >= run.frames.length - 1) setFrame(0);
                  setPlaying(!playing);
                }}
              >
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </Button>
              <input
                aria-label="Simulation playback"
                type="range"
                min={0}
                max={run.frames.length - 1}
                value={frame}
                onChange={(event) => {
                  setFrame(Number(event.target.value));
                  setPlaying(false);
                }}
              />
              <span className="muted">Minute {current?.minute ?? 0}</span>
            </div>
            <p className="muted" aria-live="polite">
              {current?.completed ?? 0} completed · {current?.active ?? 0}{" "}
              processing · {current?.waiting ?? 0} waiting
            </p>
          </div>
        </section>
      )}
      <section className="panel section-gap">
        <div className="panel-head">
          <h2>Run history</h2>
          <input
            className="input"
            style={{ maxWidth: 230 }}
            placeholder="Filter simulations…"
            aria-label="Filter simulations"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => (
                    <th key={header.id}>
                      {header.column.getCanSort() ? (
                        <button
                          className="inline-actions"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          <ArrowUpDown size={11} />
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!table.getRowModel().rows.length && (
          <Empty
            title="No simulations found"
            text="Change your search or run your first simulation."
          />
        )}
      </section>
    </>
  );
}
