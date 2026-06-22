import { NextResponse } from "next/server";
import { getPasscode, setSessionCookie } from "@/lib/auth";
import { readBody } from "@/lib/http";

// POST /api/auth { passcode } —— 校验团队口令，成功写入会话 Cookie
export async function POST(req: Request) {
  const body = await readBody<{ passcode?: string }>(req);
  const passcode = (body.passcode ?? "").trim();
  if (passcode.length < 4 || passcode !== getPasscode()) {
    return NextResponse.json({ error: "INVALID_PASSCODE" }, { status: 401 });
  }
  await setSessionCookie();
  return NextResponse.json({ ok: true });
}
