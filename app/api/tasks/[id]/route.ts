import { NextResponse } from "next/server";
import { dbRun } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { getMember, getTask } from "@/lib/queries";
import { readBody } from "@/lib/http";

// PATCH /api/tasks/:id —— 负责人改派 / 退回（done -> todo）
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const { id } = await params;
  const task = await getTask(Number(id));
  if (!task) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const body = await readBody<{ assignee_id?: number; action?: string }>(req);

  // 退回：把已完成任务打回待办（用于"退一步重做"）
  if (body.action === "reopen") {
    await dbRun(
      "UPDATE tasks SET status = 'todo', submitted_at = NULL, submitted_by = NULL WHERE id = ?",
      [task.id]
    );
    return NextResponse.json({ ok: true });
  }

  // 改派
  if (body.assignee_id != null) {
    const assignee = await getMember(Number(body.assignee_id));
    if (!assignee || assignee.is_active !== 1) {
      return NextResponse.json({ error: "INVALID_ASSIGNEE" }, { status: 400 });
    }
    await dbRun("UPDATE tasks SET assignee_id = ? WHERE id = ?", [
      assignee.id,
      task.id,
    ]);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "NO_OP" }, { status: 400 });
}

// DELETE /api/tasks/:id —— 负责人删除任务
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const { id } = await params;
  const task = await getTask(Number(id));
  if (!task) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  await dbRun("DELETE FROM tasks WHERE id = ?", [task.id]);
  return NextResponse.json({ ok: true });
}
