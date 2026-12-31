"use client";
import { useState } from "react";
import Link from "next/link";
import { Brand, Field } from "@/components/patterns";
import { Button } from "@/components/ui/button";

export default function ForgotPassword() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <main
      id="main-content"
      className="content"
      style={{ maxWidth: 460, paddingTop: 80 }}
    >
      <Brand />
      <form
        className="panel project-card section-gap"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
      >
        <h1>Reset your password</h1>
        <Field label="Email">
          <input type="email" required autoComplete="email" />
        </Field>
        <Button>Request reset</Button>
        {submitted && (
          <p role="status">
            Password reset delivery requires the future authentication service.
            You can continue to the local demo workspace.
          </p>
        )}
        <Link href="/sign-in">Back to sign in</Link>
      </form>
    </main>
  );
}
