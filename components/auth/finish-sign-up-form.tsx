"use client";
import { authClient } from "@/lib/auth-client";
import { Field } from "../patterns";
import { AuthForm, problemText } from "./auth-form";

export function FinishSignUpForm({
  email,
  token,
  next,
}: {
  email: string;
  token: string;
  next: string;
}) {
  const invited = next !== "/projects";
  return (
    <AuthForm
      title="Finish your account"
      intro={
        email +
        " is confirmed." +
        (invited
          ? ""
          : " Your workspace starts with three worked examples you can change.")
      }
      submitLabel="Create account"
      submit={async ({ name, password, workspaceName }) => {
        const { error } = await authClient.signUp.email(
          {
            name: name.trim(),
            email,
            password,
            workspaceName: workspaceName?.trim() || undefined,
          },
          { headers: { "x-sign-up-token": token } },
        );
        if (error) return problemText(error);
        window.location.assign(next);
      }}
    >
      {/* Lets password managers save the address with the password. */}
      <input
        type="email"
        name="username"
        value={email}
        readOnly
        hidden
        autoComplete="username"
      />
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
