import { NextResponse } from "next/server";
import { dbRun } from "@/lib/db";
import { getCurrentMember, requireOwner } from "@/lib/auth";
import { listProjectsWithProgress } from "@/lib/queries";
import { readBody } from "@/lib/http";

// GET /api/projects —— 进度总览（所有登录成员可见）
export async function GET() {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "NO_AUTH" }, { status: 401 });
  }
  return NextResponse.json({ projects: await listProjectsWithProgress() });
}

// POST /api/projects { name, description } —— 仅负责人建项目
export async function POST(req: Request) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const body = await readBody<{ name?: string; description?: string }>(req);
  const name = (body.name ?? "").trim();
  const description = (body.description ?? "").trim();
  if (name.length < 1 || name.length > 30) {
    return NextResponse.json({ error: "INVALID_NAME" }, { status: 400 });
  }
  if (description.length > 200) {
    return NextResponse.json({ error: "DESC_TOO_LONG" }, { status: 400 });
  }
  const info = await dbRun(
    "INSERT INTO projects (name, description) VALUES (?, ?)",
    [name, description || null]
  );
  return NextResponse.json({ id: info.lastInsertRowid }, { status: 201 });
}
