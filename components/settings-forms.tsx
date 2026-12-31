"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { setPasswordAction } from "@/lib/actions";
import { authClient } from "@/lib/auth-client";
import { GoogleButton } from "./auth/google-button";
import { Field } from "./patterns";
import { Button } from "./ui/button";

function SettingsForm({
  title,
  submitLabel,
  success,
  submit,
  children,
}: {
  title: string;
  submitLabel: string;
  success: string;
  submit: (
    value: (name: string) => string,
  ) => Promise<{ error: { message?: string } | null }>;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="form settings-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        setBusy(true);
        try {
          const { error } = await submit((name) => String(values.get(name)));
          if (error)
            toast.error(error.message ?? "That did not work. Try again.");
          else {
            toast.success(success);
            form
              .querySelectorAll<HTMLInputElement>("input[type=password]")
              .forEach((input) => (input.value = ""));
            router.refresh();
          }
        } catch {
          toast.error("Could not reach the server. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>{title}</h2>
      {children}
      <Button disabled={busy}>{submitLabel}</Button>
    </form>
  );
}

export function SettingsForms({
  name,
  email,
  workspace,
  canManage,
  hasPassword,
  google,
  googleProblem,
}: {
  name: string;
  email: string;
  workspace: { id: string; name: string };
  canManage: boolean;
  hasPassword: boolean;
  google: "connected" | "available" | "off";
  googleProblem?: string;
}) {
  return (
    <>
      <SettingsForm
        title="You"
        submitLabel="Save name"
        success="Name saved."
        submit={(value) => authClient.updateUser({ name: value("name").trim() })}
      >
        <Field label="Name">
          <input
            name="name"
            defaultValue={name}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
          />
        </Field>
        <p className="muted">You sign in with {email}.</p>
      </SettingsForm>
      {canManage && (
        <SettingsForm
          title="Workspace"
          submitLabel="Save workspace name"
          success="Workspace name saved."
          submit={(value) =>
            authClient.organization.update({
              organizationId: workspace.id,
              data: { name: value("workspace").trim() },
            })
          }
        >
          <Field label="Workspace name">
            <input
              name="workspace"
              defaultValue={workspace.name}
              required
              minLength={2}
              maxLength={80}
            />
          </Field>
        </SettingsForm>
      )}
      {google !== "off" && (
        <section className="form settings-form">
          <h2>Google</h2>
          {googleProblem && (
            <p role="alert" className="form-error">
              {googleProblem}
            </p>
          )}
          {google === "connected" ? (
            <p className="muted">
              Connected. You can sign in with Google
              {hasPassword ? " or your password." : "."}
            </p>
          ) : (
            <>
              <p className="muted">
                Connect the Google account that uses {email} to sign in with
                either.
              </p>
              <GoogleButton
                connect
                label="Connect Google"
                next="/settings"
                back="/settings"
              />
            </>
          )}
        </section>
      )}
      {hasPassword ? (
      <SettingsForm
        key="change"
        title="Password"
        submitLabel="Change password"
        success="Password changed. Other devices were signed out."
        submit={(value) =>
          authClient.changePassword({
            currentPassword: value("current"),
            newPassword: value("new"),
            revokeOtherSessions: true,
          })
        }
      >
        <Field label="Current password">
          <input
            name="current"
            type="password"
            required
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password (at least 8 characters)">
          <input
            name="new"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
          />
        </Field>
      </SettingsForm>
      ) : (
        <SettingsForm
          key="set"
          title="Password"
          submitLabel="Set password"
          success="Password set. You can now sign in either way."
          submit={(value) => setPasswordAction(value("new"))}
        >
          <Field label="Password (at least 8 characters)">
            <input
              name="new"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
            />
          </Field>
        </SettingsForm>
      )}
    </>
  );
}
