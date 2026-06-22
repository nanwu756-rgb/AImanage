import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { MyTasks } from "./my-tasks";

export const dynamic = "force-dynamic";

export default async function MePage() {
  const member = await getCurrentMember();
  if (!member) redirect("/");

  return (
    <div className="min-h-screen">
      <TopBar member={member} />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <MyTasks memberName={member.name} />
      </main>
    </div>
  );
}
