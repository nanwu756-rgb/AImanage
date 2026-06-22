import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { AdminHome } from "./admin-home";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const member = await getCurrentMember();
  if (!member) redirect("/");
  if (member.role !== "owner") redirect("/me");

  return (
    <div className="min-h-screen">
      <TopBar member={member} />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <AdminHome />
      </main>
    </div>
  );
}
