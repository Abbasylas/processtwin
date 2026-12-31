"use client";
import Link from "next/link";
import { Brand, Field } from "@/components/patterns";
export default function SignIn() {
  return (
    <main
      id="main-content"
      className="content"
      style={{ maxWidth: 460, paddingTop: 80 }}
    >
      <Brand />
      <form
        className="panel project-card section-gap"
        onSubmit={(e) => {
          e.preventDefault();
          location.assign("/");
        }}
      >
        <h1>Welcome back</h1>
        <p>Enter the local demonstration workspace.</p>
        <Field label="Email">
          <input type="email" required autoComplete="email" />
        </Field>
        <button className="button primary">Continue to demo</button>
        <p>
          Demo access uses local browser data. Production authentication
          requires backend integration.
        </p>
        <Link href="/sign-up">Create a workspace</Link>
        <Link href="/forgot-password">Reset password</Link>
      </form>
    </main>
  );
}
