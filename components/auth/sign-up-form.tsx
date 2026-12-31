"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Field } from "../patterns";
import { AuthForm, problemText } from "./auth-form";

export function SignUpForm({ next, email }: { next: string; email?: string }) {
  const invited = next !== "/projects";
  return (
    <AuthForm
      title="Create your account"
      intro={
        invited
          ? "Use the email address your invitation was sent to."
          : "Your workspace starts with three worked examples you can change."
      }
      submitLabel="Create account"
      submit={async ({ name, email, password, workspaceName }) => {
        const { error } = await authClient.signUp.email({
          name: name.trim(),
          email,
          password,
          workspaceName: workspaceName?.trim() || undefined,
        });
        if (error) return problemText(error);
        window.location.assign(next);
      }}
      footer={
        <span>
          Already have an account?{" "}
          <Link
            href={
              invited
                ? "/sign-in?next=" + encodeURIComponent(next)
                : "/sign-in"
            }
          >
            Sign in
          </Link>
        </span>
      }
    >
      <Field label="Your name">
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
        />
      </Field>
      {!invited && (
        <Field label="Workspace name (optional)">
          <input
            name="workspaceName"
            maxLength={80}
            autoComplete="organization"
            placeholder="Your team or company…"
          />
        </Field>
      )}
      <Field label="Email">
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={email}
        />
      </Field>
      <Field label="Password (at least 8 characters)">
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
        />
      </Field>
    </AuthForm>
  );
}
