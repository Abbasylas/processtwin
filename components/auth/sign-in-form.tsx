"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Field } from "../patterns";
import { AuthForm, problemText } from "./auth-form";

export function SignInForm({ next, email }: { next: string; email?: string }) {
  return (
    <AuthForm
      title="Sign in"
      submitLabel="Sign in"
      submit={async ({ email, password }) => {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) return problemText(error);
        window.location.assign(next);
      }}
      footer={
        <>
          <Link href="/forgot-password">Forgot your password?</Link>
          <span>
            New here?{" "}
            <Link
              href={
                next === "/projects"
                  ? "/sign-up"
                  : "/sign-up?next=" + encodeURIComponent(next)
              }
            >
              Create an account
            </Link>
          </span>
        </>
      }
    >
      <Field label="Email">
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={email}
        />
      </Field>
      <Field label="Password">
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </Field>
    </AuthForm>
  );
}
