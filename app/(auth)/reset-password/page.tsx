import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer", // The address contains the reset token.
};
export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token === "string") return <ResetPasswordForm token={token} />;
  return (
    <div className="auth-panel">
      <h1>This link has expired</h1>
      <p className="muted">
        Reset links work once, for one hour. You can request another.
      </p>
      <Link href="/forgot-password">Request a new link</Link>
    </div>
  );
}
