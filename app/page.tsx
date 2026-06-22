import { redirect } from "next/navigation";
import { getCurrentMember, hasSession } from "@/lib/auth";
import { listMembers } from "@/lib/queries";
import { GateClient } from "./gate-client";

export const dynamic = "force-dynamic";

export default async function Home() {
  const member = await getCurrentMember();
  if (member) {
    redirect(member.role === "owner" ? "/admin" : "/me");
  }

  const session = await hasSession();
  // 已通过口令但未选身份：带上成员列表给身份选择页
  const members = session
    ? (await listMembers()).map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
      }))
    : [];

  return <GateClient hasSession={session} members={members} />;
}
