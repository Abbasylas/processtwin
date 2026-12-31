import { ProjectEditor } from "@/components/project-editor";
import { loadProject } from "@/lib/project-page";

export default async function ProcessPage({
  params,
}: PageProps<"/projects/[id]">) {
  const { project, canEdit } = await loadProject((await params).id);
  return (
    <ProjectEditor key={project.id} project={project} canEdit={canEdit} />
  );
}
