import { Button } from "./ui/button";

export function SaveStatus({
  status,
  error,
}: {
  status: "saved" | "saving" | "error";
  error: string;
}) {
  if (status === "error")
    return (
      <p role="alert" className="save-status form-error">
        {error}
        {error.includes("Reload") && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Reload
          </Button>
        )}
      </p>
    );
  return (
    <p role="status" className="save-status muted">
      {status === "saving" ? "Saving…" : "All changes saved"}
    </p>
  );
}
