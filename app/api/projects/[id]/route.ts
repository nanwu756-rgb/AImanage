import { NextResponse } from "next/server";
import { dbRun } from "@/lib/db";
import { getCurrentMember, requireOwner } from "@/lib/auth";
import { getProject, listTasksByProject } from "@/lib/queries";
import { readBody } from "@/lib/http";
import type { ProjectStatus } from "@/lib/types";

// GET /api/projects/:id —— 项目详情 + 任务列表
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await getCurrentMember())) {
    return NextResponse.json({ error: "NO_AUTH" }, { status: 401 });
  }
  const { id } = await params;
  const project = await getProject(Number(id));
  if (!project) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({
    project,
    tasks: await listTasksByProject(project.id),
  });
}

// PATCH /api/projects/:id { status } —— 负责人手动标记完成/归档/恢复
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const { id } = await params;
  const project = await getProject(Number(id));
  if (!project) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const body = await readBody<{ status?: ProjectStatus }>(req);
  const valid: ProjectStatus[] = ["active", "done", "archived"];
  if (!body.status || !valid.includes(body.status)) {
    return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });
  }
  await dbRun("UPDATE projects SET status = ? WHERE id = ?", [
    body.status,
    project.id,
  ]);
  return NextResponse.json({ ok: true });
}
