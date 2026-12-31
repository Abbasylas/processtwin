import type { Metadata } from "next";
import { PageTitle } from "@/components/patterns";
import { SettingsForms } from "@/components/settings-forms";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { googleEnabled, googleProblem } from "@/lib/google";
import { can } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage({
  searchParams,
}: PageProps<"/settings">) {
  const { error } = await searchParams;
  const { user, workspace, context } = await requireWorkspace();
  const accounts = await auth.api.listUserAccounts({
    headers: await headers(),
  });
  const has = (provider: string) =>
    accounts.some((account) => account.providerId === provider);
  return (
    <>
      <PageTitle
        title="Settings"
        description="Your account and this workspace."
      />
      <SettingsForms
        name={user.name}
        email={user.email}
        workspace={{ id: workspace.id, name: workspace.name }}
        hasPassword={has("credential")}
        google={has("google") ? "connected" : googleEnabled ? "available" : "off"}
        googleProblem={googleProblem(error)}
        canManage={can(context.role, "manage")}
      />
    </>
  );
}
