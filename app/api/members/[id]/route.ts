import { NextResponse } from "next/server";
import { dbOne, dbRun } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { getMember } from "@/lib/queries";
import { readBody } from "@/lib/http";

// PATCH /api/members/:id { role? } —— 改角色（保证至少保留 1 名 owner）
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const { id } = await params;
  const memberId = Number(id);
  const member = await getMember(memberId);
  if (!member) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const body = await readBody<{ role?: string }>(req);
  const role = body.role === "owner" ? "owner" : "member";

  // 不允许把最后一个 owner 降级
  if (member.role === "owner" && role === "member") {
    const owners = (await dbOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM members WHERE role = 'owner' AND is_active = 1"
    ))!;
    if (owners.c <= 1) {
      return NextResponse.json({ error: "LAST_OWNER" }, { status: 409 });
    }
  }

  await dbRun("UPDATE members SET role = ? WHERE id = ?", [role, memberId]);
  return NextResponse.json({ ok: true });
}

// DELETE /api/members/:id —— 软删除（保留历史任务归属）
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireOwner())) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const { id } = await params;
  const memberId = Number(id);
  const member = await getMember(memberId);
  if (!member) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  if (member.role === "owner") {
    const owners = (await dbOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM members WHERE role = 'owner' AND is_active = 1"
    ))!;
    if (owners.c <= 1) {
      return NextResponse.json({ error: "LAST_OWNER" }, { status: 409 });
    }
  }
  // 仍有未完成任务时阻止删除，提示先转派
  const pending = (await dbOne<{ c: number }>(
    "SELECT COUNT(*) AS c FROM tasks WHERE assignee_id = ? AND status != 'done'",
    [memberId]
  ))!;
  if (pending.c > 0) {
    return NextResponse.json(
      { error: "HAS_PENDING_TASKS", count: pending.c },
      { status: 409 }
    );
  }
  await dbRun("UPDATE members SET is_active = 0 WHERE id = ?", [memberId]);
  return NextResponse.json({ ok: true });
}
