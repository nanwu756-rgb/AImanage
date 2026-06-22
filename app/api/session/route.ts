import { NextResponse } from "next/server";
import {
  clearAuth,
  getCurrentMember,
  hasSession,
  setMemberCookie,
} from "@/lib/auth";
import { getMember } from "@/lib/queries";
import { readBody } from "@/lib/http";

// GET /api/session —— 返回当前会话/身份状态，前端用于路由判断
export async function GET() {
  const session = await hasSession();
  const member = await getCurrentMember();
  return NextResponse.json({ session, member });
}

// POST /api/session { member_id } —— 选择身份，写入 member_id Cookie
export async function POST(req: Request) {
  if (!(await hasSession())) {
    return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  }
  const body = await readBody<{ member_id?: number }>(req);
  const id = Number(body.member_id);
  const member = await getMember(id);
  if (!member || member.is_active !== 1) {
    return NextResponse.json({ error: "INVALID_MEMBER" }, { status: 400 });
  }
  await setMemberCookie(id);
  return NextResponse.json({ ok: true, member });
}

// DELETE /api/session —— 退出登录
export async function DELETE() {
  await clearAuth();
  return NextResponse.json({ ok: true });
}
