import { NextResponse } from "next/server";
import { dbRun } from "@/lib/db";
import { getCurrentMember } from "@/lib/auth";
import { getTask } from "@/lib/queries";

// POST /api/tasks/:id/submit —— 成员一键提交即完成
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "NO_AUTH" }, { status: 401 });
  }
  const { id } = await params;
  const task = await getTask(Number(id));
  if (!task) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  // 只能提交派给自己、且尚未完成的任务
  if (task.assignee_id !== member.id) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  if (task.status === "done") {
    return NextResponse.json({ error: "ALREADY_DONE" }, { status: 409 });
  }
  await dbRun(
    `UPDATE tasks
       SET status = 'done', submitted_at = datetime('now'), submitted_by = ?
     WHERE id = ?`,
    [member.id, task.id]
  );
  return NextResponse.json({ ok: true });
}
