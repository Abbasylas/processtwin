"use client";
import { Button } from "@/components/ui/button";

export default function ErrorPage() {
  return (
    <main id="main-content" className="auth-page">
      <div className="auth-panel">
        <h1>Something went wrong</h1>
        <p className="muted">
          Your saved work is safe. If this keeps happening, check that Docker is
          running, then try again.
        </p>
        <div>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </div>
    </main>
  );
}
