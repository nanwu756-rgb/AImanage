import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { OverviewBoard } from "./overview-board";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const member = await getCurrentMember();
  if (!member) redirect("/");

  return (
    <div className="min-h-screen">
      <TopBar member={member} />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <OverviewBoard isOwner={member.role === "owner"} />
      </main>
    </div>
  );
}
