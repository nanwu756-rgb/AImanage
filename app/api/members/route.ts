import { NextResponse } from "next/server";
import { dbOne, dbRun } from "@/lib/db";
import { hasSession, requireOwner } from "@/lib/auth";
import { listMembers } from "@/lib/queries";
import { readBody } from "@/lib/http";

// GET /api/members —— 进入身份选择页前需先通过口令（会话有效即可读取活跃成员）
export async function GET(req: Request) {
  if (!(await hasSession())) {
    return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const includeInactive = searchParams.get("all") === "1";
  // 含停用成员的完整列表仅对负责人开放
  if (includeInactive && !(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  return NextResponse.json({ members: await listMembers(includeInactive) });
}

// POST /api/members { name, role } —— 仅负责人可新增成员
export async function POST(req: Request) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const body = await readBody<{ name?: string; role?: string }>(req);
  const name = (body.name ?? "").trim();
  const role = body.role === "owner" ? "owner" : "member";
  if (name.length < 1 || name.length > 12) {
    return NextResponse.json({ error: "INVALID_NAME" }, { status: 400 });
  }
  const dup = await dbOne(
    "SELECT id FROM members WHERE name = ? AND is_active = 1",
    [name]
  );
  if (dup) {
    return NextResponse.json({ error: "NAME_EXISTS" }, { status: 409 });
  }
  const info = await dbRun(
    "INSERT INTO members (name, role) VALUES (?, ?)",
    [name, role]
  );
  return NextResponse.json({ id: info.lastInsertRowid }, { status: 201 });
}
