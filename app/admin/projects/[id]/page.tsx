import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { getProject } from "@/lib/queries";
import { TopBar } from "@/components/TopBar";
import { ProjectDetail } from "./project-detail";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const member = await getCurrentMember();
  if (!member) redirect("/");
  if (member.role !== "owner") redirect("/me");

  const { id } = await params;
  const project = await getProject(Number(id));
  if (!project) redirect("/admin");

  return (
    <div className="min-h-screen">
      <TopBar member={member} />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <ProjectDetail projectId={project.id} />
      </main>
    </div>
  );
}
