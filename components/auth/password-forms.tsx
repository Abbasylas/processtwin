"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Field } from "../patterns";
import { AuthForm, problemText } from "./auth-form";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <div className="auth-panel" role="status">
        <h1>Check your email</h1>
        <p className="muted">
          If an account uses that address, a reset link is on its way. It works
          for one hour.
        </p>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    );
  return (
    <AuthForm
      title="Reset your password"
      intro="Enter your email and we’ll send you a link to choose a new one."
      submitLabel="Send reset link"
      submit={async ({ email }) => {
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/reset-password",
        });
        if (error) return problemText(error);
        setSent(true);
      }}
      footer={<Link href="/sign-in">Back to sign in</Link>}
    >
      <Field label="Email">
        <input name="email" type="email" required autoComplete="email" />
      </Field>
    </AuthForm>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  return (
    <AuthForm
      title="Choose a new password"
      intro="You’ll be signed out everywhere and can then sign in again."
      submitLabel="Save new password"
      submit={async ({ password }) => {
        const { error } = await authClient.resetPassword({
          newPassword: password,
          token,
        });
        if (error) return problemText(error);
        window.location.assign("/sign-in");
      }}
    >
      <Field label="New password (at least 8 characters)">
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
