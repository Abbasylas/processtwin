import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AcceptInvitation,
  SignOutTo,
} from "@/components/auth/accept-invitation";
import { findInvitation } from "@/lib/data/workspaces";
import { roleNames } from "@/lib/permissions";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Invitation",
  referrer: "no-referrer",
};
export default async function InvitePage({ params }: PageProps<"/invite/[id]">) {
  const { id } = await params;
  const [invitation, session] = await Promise.all([
    findInvitation(id),
    getSession(),
  ]);
  if (!invitation)
    return (
      <div className="auth-panel">
        <h1>This invitation is no longer valid</h1>
        <p className="muted">
          It may have expired, been cancelled or already been used. Ask the
          workspace owner for a new one.
        </p>
        <Link href="/projects">Go to your projects</Link>
      </div>
    );
  const signUp =
    "/sign-up?next=" +
    encodeURIComponent("/invite/" + id) +
    "&email=" +
    encodeURIComponent(invitation.email);
  if (!session) redirect(signUp);
  if (session.user.email.toLowerCase() !== invitation.email.toLowerCase())
    return (
      <div className="auth-panel">
        <h1>This invitation is for someone else</h1>
        <p className="muted">
          It was sent to {invitation.email}, but you are signed in as{" "}
          {session.user.email}.
        </p>
        <SignOutTo href={signUp} label="Sign out and use the invited email" />
      </div>
    );
  return (
    <AcceptInvitation
      id={id}
      organizationName={invitation.organizationName}
      roleName={roleNames[invitation.role]}
    />
  );
}
