"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Pause, Play } from "lucide-react";
import { useAction } from "@/hooks/use-action";
import { createReportAction } from "@/lib/actions";
import { downloadRun, money } from "@/lib/format";
import type { Resource, Run } from "@/lib/model";
import { describeRun } from "@/lib/verdict";
import { CostTable } from "./cost-table";
import { PlaybackGraph } from "./playback-graph";
import { Button } from "./ui/button";

export function RunDetail({
  run,
  resources,
  canEdit,
}: {
  run: Run;
  resources: Resource[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const action = useAction();
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = run.frames.length - 1;
  useEffect(() => {
    if (!playing) return;
    if (frame >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setFrame(frame + 1), 180);
    return () => clearTimeout(timer);
  }, [playing, frame, last]);
  const current = run.frames[frame];
  const stock = Object.entries(current?.inventory ?? {});
  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>{run.name}</h2>
          <p className="muted">
            {run.config.minutes} minutes, one arrival every{" "}
            {run.config.interval} minutes, seed {run.config.seed}
          </p>
        </div>
        <div className="inline-actions">
          <Button variant="outline" onClick={() => downloadRun(run)}>
            Export CSV
          </Button>
          {canEdit && (
            <Button
              variant="outline"
              disabled={action.busy}
              onClick={() =>
                void action.run(
                  () => createReportAction(run.id),
                  (id) =>
                    router.push(
                      "/projects/" + run.projectId + "/reports/" + id,
                    ),
                )
              }
            >
              Save as report
            </Button>
          )}
        </div>
      </div>
      <p className="answer">{describeRun(run)}</p>
      <dl className="metrics">
        {[
          ["Completed", run.completed],
          ["Average wait", run.averageWait.toFixed(1) + " min"],
          ["Time in use", (run.utilization * 100).toFixed(1) + "%"],
          ["Cost", money(run.cost, run.breakdown?.settings.currency)],
        ].map(([label, value]) => (
          <div className="metric" key={label}>
            <dt className="muted">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {run.breakdown && (
        <details className="cost-details">
          <summary>Where the money goes</summary>
          <CostTable
            plans={[
              {
                ...run,
                name: "This run",
                waiting: run.frames.at(-1)?.waiting ?? 0,
                breakdown: run.breakdown,
              },
            ]}
          />
        </details>
      )}
      <div
        className="chart-wrap"
        style={{ height: 230 }}
        role="img"
        aria-label={
          "Completed and waiting over time. By the end, " +
          run.completed +
          " were completed and " +
          (run.frames.at(-1)?.waiting ?? 0) +
          " were still waiting."
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={run.frames}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis
              dataKey="minute"
              tickLine={false}
              axisLine={false}
              minTickGap={48}
            />
            <Legend verticalAlign="top" align="right" iconType="plainline" />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip
              labelFormatter={(minute) => "Minute " + minute}
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--line)",
              }}
            />
            <Area
              dataKey="completed"
              name="Completed"
              stroke="var(--brand)"
              fill="none"
              strokeWidth={2}
            />
            <Area
              dataKey="waiting"
              name="Waiting"
              stroke="var(--warn)"
              fill="none"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {run.graph && current?.nodes && (
        <PlaybackGraph graph={run.graph} frame={current} />
      )}
      <div className="play-controls">
        <Button
          variant="outline"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            if (frame >= last) setFrame(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </Button>
        <input
          aria-label="Time in the run"
          aria-valuetext={"Minute " + (current?.minute ?? 0)}
          type="range"
          min={0}
          max={last}
          value={frame}
          onChange={(event) => {
            setFrame(Number(event.target.value));
            setPlaying(false);
          }}
        />
        <span className="muted">Minute {current?.minute ?? 0}</span>
      </div>
      <p className="muted">
        {current?.completed ?? 0} completed, {current?.active ?? 0} in progress,{" "}
        {current?.waiting ?? 0} waiting
        {stock.map(
          ([id, left]) =>
            ", " +
            left +
            " " +
            (resources.find((item) => item.id === id)?.name ?? "stock") +
            " left",
        )}
      </p>
    </section>
  );
}
