"use client";
import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import { deleteReportAction } from "@/lib/actions";
import type { Report } from "@/lib/model";
import { ConfirmDialog, Empty, LocalDate } from "./patterns";
import { Button } from "./ui/button";

export function ReportList({
  projectId,
  reports,
  canEdit,
}: {
  projectId: string;
  reports: Pick<Report, "id" | "name" | "created" | "comparison">[];
  canEdit: boolean;
}) {
  const { busy, run } = useAction();
  const [deleting, setDeleting] = useState<{ id: string; name: string }>();
  if (!reports.length)
    return (
      <Empty
        title="No reports yet"
        text="Compare options in Scenarios, or save a run as a report."
      />
    );
  return (
    <>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Report</th>
            <th>Type</th>
            <th>Date</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr key={report.id}>
              <td>
                <Link href={"/projects/" + projectId + "/reports/" + report.id}>
                  <strong>{report.name}</strong>
                </Link>
              </td>
              <td>{report.comparison ? "Comparison" : "Single run"}</td>
              <td><LocalDate value={report.created} /></td>
              <td>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label={"Delete report " + report.name}
                    onClick={() => setDeleting(report)}
                  >
                    Delete
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {deleting && (
      <ConfirmDialog
        title={"Delete “" + deleting.name + "”?"}
        description="The run it came from is kept. This cannot be undone."
        confirmLabel="Delete report"
        busy={busy}
        confirm={() =>
          void run(
            () => deleteReportAction(deleting.id),
            () => setDeleting(undefined),
          )
        }
        close={() => setDeleting(undefined)}
      />
    )}
    </>
  );
}
