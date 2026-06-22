import { NextResponse } from "next/server";
import { dbRun } from "@/lib/db";
import { getCurrentMember, requireOwner } from "@/lib/auth";
import { getMember, getProject, listTasksByAssignee } from "@/lib/queries";
import { readBody } from "@/lib/http";

// GET /api/tasks?mine=1 —— 当前成员自己的任务（成员视角）
export async function GET(req: Request) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "NO_AUTH" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  if (searchParams.get("mine") === "1") {
    return NextResponse.json({ tasks: await listTasksByAssignee(member.id) });
  }
  return NextResponse.json({ tasks: [] });
}

// POST /api/tasks —— 负责人建任务并派单
export async function POST(req: Request) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const body = await readBody<{
    project_id?: number;
    title?: string;
    description?: string;
    assignee_id?: number;
    due_date?: string;
  }>(req);

  const project = await getProject(Number(body.project_id));
  if (!project) {
    return NextResponse.json({ error: "INVALID_PROJECT" }, { status: 400 });
  }
  const title = (body.title ?? "").trim();
  if (title.length < 1 || title.length > 40) {
    return NextResponse.json({ error: "INVALID_TITLE" }, { status: 400 });
  }
  const description = (body.description ?? "").trim();
  if (description.length > 300) {
    return NextResponse.json({ error: "DESC_TOO_LONG" }, { status: 400 });
  }

  const assignee = await getMember(Number(body.assignee_id));
  if (!assignee || assignee.is_active !== 1) {
    return NextResponse.json({ error: "INVALID_ASSIGNEE" }, { status: 400 });
  }

  const dueDate = (body.due_date ?? "").trim() || null;
  if (dueDate) {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (dueDate < todayStr) {
      return NextResponse.json({ error: "DUE_IN_PAST" }, { status: 400 });
    }
  }

  const info = await dbRun(
    `INSERT INTO tasks (project_id, title, description, assignee_id, due_date)
       VALUES (?, ?, ?, ?, ?)`,
    [project.id, title, description || null, assignee.id, dueDate]
  );
  return NextResponse.json({ id: info.lastInsertRowid }, { status: 201 });
}
