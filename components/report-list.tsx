"use client";
import Link from "next/link";
import { useAction } from "@/hooks/use-action";
import { deleteReportAction } from "@/lib/actions";
import { shortDate } from "@/lib/format";
import type { Report } from "@/lib/model";
import { Empty } from "./patterns";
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
  if (!reports.length)
    return (
      <Empty
        title="No reports yet"
        text="Compare options in Scenarios, or save a run as a report."
      />
    );
  return (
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
              <td>{shortDate(report.created)}</td>
              <td>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label={"Delete report " + report.name}
                    onClick={() => void run(() => deleteReportAction(report.id))}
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
  );
}
