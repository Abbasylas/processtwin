"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RunSummary } from "@/lib/data/runs";

export function WaitTrend({ runs }: { runs: RunSummary[] }) {
  const data = runs
    .slice(0, 20)
    .reverse()
    .map((run) => ({
      id: run.id,
      name: run.name,
      wait: Number(run.averageWait.toFixed(1)),
    }));
  return (
    <section className="trend">
      <h2>Average wait, oldest run to newest</h2>
      <div
        className="chart-wrap"
        role="img"
        aria-label={data
          .map((run) => run.name + ": " + run.wait + " minutes")
          .join(", ")}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: 4 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis
              dataKey="id"
              tickFormatter={(id) =>
                data.find((run) => run.id === id)?.name.slice(0, 18) ?? ""
              }
              tickLine={false}
              axisLine={false}
            />
            <YAxis tickLine={false} axisLine={false} unit=" min" />
            <Tooltip
              cursor={{ fill: "var(--soft)" }}
              labelFormatter={(id) =>
                data.find((run) => run.id === id)?.name ?? ""
              }
              formatter={(value) => [value + " min", "Average wait"]}
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--line)",
              }}
            />
            <Bar
              dataKey="wait"
              fill="var(--brand)"
              maxBarSize={36}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
