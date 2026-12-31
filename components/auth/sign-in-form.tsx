"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Field } from "../patterns";
import { AuthForm, problemText } from "./auth-form";
import { GoogleButton } from "./google-button";

export function SignInForm({
  next,
  email,
  google,
  notice,
  connectGoogle,
}: {
  next: string;
  email?: string;
  google: boolean;
  notice?: string;
  /** Connect Google straight after the password was accepted. */
  connectGoogle: boolean;
}) {
  const here =
    next === "/projects"
      ? "/sign-in"
      : "/sign-in?next=" + encodeURIComponent(next);
  return (
    <AuthForm
      title="Sign in"
      notice={notice}
      submitLabel={connectGoogle ? "Sign in and connect Google" : "Sign in"}
      alternative={
        google &&
        !connectGoogle && (
          <GoogleButton label="Continue with Google" next={next} back={here} />
        )
      }
      submit={async ({ email, password }) => {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) return problemText(error);
        if (connectGoogle) {
          const link = await authClient.linkSocial({
            provider: "google",
            callbackURL: next,
            errorCallbackURL: "/settings",
          });
          if (!link.error) return;
        }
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
