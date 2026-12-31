"use client";
import { authClient } from "@/lib/auth-client";
import { AuthForm, problemText } from "./auth-form";

export function AcceptInvitation({
  id,
  organizationName,
  roleName,
}: {
  id: string;
  organizationName: string;
  roleName: string;
}) {
  return (
    <AuthForm
      title={"Join " + organizationName}
      intro={"You’ve been invited with the " + roleName + " role."}
      submitLabel="Join workspace"
      submit={async () => {
        const { error } = await authClient.organization.acceptInvitation({
          invitationId: id,
        });
        if (error) return problemText(error);
        window.location.assign("/projects");
      }}
    />
  );
}

export function SignOutTo({ href, label }: { href: string; label: string }) {
  return (
    <button
      type="button"
      className="text-link"
      onClick={async () => {
        await authClient.signOut();
        window.location.assign(href);
      }}
    >
      {label}
    </button>
  );
}
