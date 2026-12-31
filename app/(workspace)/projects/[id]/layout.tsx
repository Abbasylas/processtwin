import type { Metadata } from "next";
import { ProjectHeader } from "@/components/project-header";
import { shiftOf } from "@/lib/settings";
import { loadProject } from "@/lib/project-page";

export async function generateMetadata({
  params,
}: LayoutProps<"/projects/[id]">): Promise<Metadata> {
  const { project } = await loadProject((await params).id);
  return { title: project.name };
}
export default async function ProjectLayout({
  children,
  params,
}: LayoutProps<"/projects/[id]">) {
  const { project, canEdit } = await loadProject((await params).id);
  return (
    <>
      <ProjectHeader
        project={{ id: project.id, name: project.name }}
        shift={shiftOf(project)}
        canEdit={canEdit}
      />
      {children}
    </>
  );
}
