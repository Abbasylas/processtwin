"use client";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";

/** Shared behaviour of the account forms: one submit, one visible error. */
export function AuthForm({
  title,
  intro,
  submitLabel,
  submit,
  children,
  footer,
  notice,
  alternative,
}: {
  title: string;
  intro?: string;
  submitLabel: string;
  /** Resolves to an error message, or nothing when it worked. */
  submit: (values: Record<string, string>) => Promise<string | void>;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** A problem from the previous step, shown until the next attempt. */
  notice?: string;
  /** Another way in, below the form. */
  alternative?: React.ReactNode;
}) {
  const [error, setError] = useState(notice ?? "");
  const [busy, setBusy] = useState(false);
  // Before scripts load, submitting would reload the page and lose the input.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="auth-panel">
      <h1>{title}</h1>
      {intro && <p className="muted">{intro}</p>}
      <form
        className="form"
        method="post"
        onSubmit={async (event) => {
          event.preventDefault();
          const values = Object.fromEntries(
            [...new FormData(event.currentTarget)].map(([key, value]) => [
              key,
              String(value),
            ]),
          );
          setBusy(true);
          setError("");
          const problem = await submit(values).catch(
            () => "Could not reach the server. Please try again.",
          );
          if (problem) setError(problem);
          setBusy(false);
        }}
      >
        {children}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Button disabled={busy || !ready}>
          {busy ? "One moment…" : submitLabel}
        </Button>
      </form>
      {alternative && (
        <>
          <p className="divider">or</p>
          {alternative}
        </>
      )}
      {footer && <div className="auth-footer">{footer}</div>}
    </div>
  );
}

export const problemText = (
  error: { status?: number; message?: string } | null,
) =>
  error
    ? error.status === 429
      ? "Too many attempts. Wait a minute, then try again."
      : (error.message ?? "Something went wrong. Please try again.")
    : undefined;
