"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import type { RunSummary } from "@/lib/data/runs";
import { money } from "@/lib/format";
import { Empty, LocalDate } from "./patterns";

const columnsIn = (currency: string): ColumnDef<RunSummary>[] => [
  {
    accessorKey: "name",
    header: "Run",
    cell: ({ row: { original } }) => (
      <Link href={"/projects/" + original.projectId + "/runs/" + original.id}>
        <strong>{original.name}</strong>
      </Link>
    ),
  },
  {
    accessorKey: "created",
    header: "Date",
    cell: ({ row }) => <LocalDate value={row.original.created} />,
  },
  { accessorKey: "completed", header: "Completed" },
  {
    accessorKey: "averageWait",
    header: "Average wait",
    cell: ({ row }) => row.original.averageWait.toFixed(1) + " min",
  },
  {
    accessorKey: "cost",
    header: "Cost",
    cell: ({ row }) => money(row.original.cost, currency),
  },
  {
    id: "unitCost",
    accessorFn: (run) => (run.completed ? run.cost / run.completed : Infinity),
    header: "Cost each",
    cell: ({ row: { original } }) =>
      original.completed ? money(original.cost / original.completed, currency) : "None",
  },
  { accessorKey: "bottleneck", header: "Longest queue at" },
];

export function RunHistory({
  runs,
  currency,
}: {
  runs: RunSummary[];
  currency: string;
}) {
  const columns = useMemo(() => columnsIn(currency), [currency]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filter, setFilter] = useState("");
  const table = useReactTable({
    data: runs,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  if (!runs.length)
    return (
      <Empty
        title="No runs yet"
        text="Run a simulation to see how this process copes with demand."
      />
    );
  return (
    <section>
      <div className="panel-head">
        <h2>Run history</h2>
        <input
          className="input"
          type="search"
          placeholder="Filter runs…"
          aria-label="Filter runs"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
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
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!table.getRowModel().rows.length && (
        <p className="muted">No run matches that filter.</p>
      )}
    </section>
  );
}
