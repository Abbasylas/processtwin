import { notFound } from "next/navigation";
import { Workspace } from "@/components/workspace";
import { views, type View } from "@/lib/navigation";
export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ view: string }>;
}) {
  const { view } = await params;
  if (!views.includes(view as View)) notFound();
  return <Workspace initialView={view as View} />;
}
