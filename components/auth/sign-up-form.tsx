"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Field } from "../patterns";
import { AuthForm, problemText } from "./auth-form";
import { GoogleButton } from "./google-button";

export function SignUpForm({
  next,
  email,
  google,
  localInbox,
}: {
  next: string;
  email?: string;
  google: boolean;
  /** Set while messages stay on this computer. */
  localInbox?: string;
}) {
  const [sentTo, setSentTo] = useState("");
  const invited = next !== "/projects";
  if (sentTo)
    return (
      <div className="auth-panel" role="status">
        <h1>Check your email</h1>
        <p className="muted">
          We sent a message to {sentTo}. Open its link within an hour to finish
          creating your account. If it is not there, check your spam folder.
        </p>
        {localInbox && (
          <p className="muted">
            No mail service is set up yet, so the message is in the{" "}
            <a href={localInbox} target="_blank" rel="noreferrer">
              local inbox
            </a>
            .
          </p>
        )}
        <button
          type="button"
          className="text-link"
          onClick={() => setSentTo("")}
        >
          Send it again or use another email
        </button>
      </div>
    );
  return (
    <AuthForm
      title="Create your account"
      intro={
        invited
          ? "Use the email address your invitation was sent to. We’ll send it a link to confirm."
          : "We’ll email you a link to confirm the address is yours."
      }
      submitLabel="Continue with email"
      alternative={
        google && (
          <GoogleButton
            label="Continue with Google"
            next={next}
            back={
              invited ? "/sign-in?next=" + encodeURIComponent(next) : "/sign-in"
            }
          />
        )
      }
      submit={async ({ email }) => {
        const { error } = await authClient.$fetch("/sign-up/request", {
          method: "POST",
          body: { email, next },
        });
        if (error) return problemText(error);
        setSentTo(email);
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
      <Field label="Email">
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={sentTo || email}
        />
      </Field>
    </AuthForm>
  );
}
