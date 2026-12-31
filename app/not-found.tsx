import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="auth-page">
      <h1>We can’t find that page</h1>
      <p className="muted">
        It may have been deleted, or it belongs to another workspace.
      </p>
      <Link href="/projects">Go to your projects</Link>
    </main>
  );
}
