import type { Metadata } from "next";
import { PageTitle } from "@/components/patterns";
import { SettingsForms } from "@/components/settings-forms";
import { can } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() {
  const { user, workspace, context } = await requireWorkspace();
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
        canManage={can(context.role, "manage")}
      />
    </>
  );
}
