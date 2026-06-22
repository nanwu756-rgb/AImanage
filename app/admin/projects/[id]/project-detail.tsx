"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { api, errText, fetcher } from "@/lib/fetcher";
import { SegmentedProgress } from "@/components/SegmentedProgress";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { Toaster, toast } from "@/components/Toast";
import {
  ArrowLeft,
  Plus,
  Check,
  Archive,
  Rotate,
  Trash,
} from "@/components/icons";
import type { Member, Project, TaskWithNames } from "@/lib/types";

const GROUPS: { key: string; label: string; dot: string }[] = [
  { key: "todo", label: "待办", dot: "bg-neutral-300" },
  { key: "doing", label: "进行中", dot: "bg-accent-500" },
  { key: "done", label: "已完成", dot: "bg-green-500" },
];

function isOverdue(t: TaskWithNames) {
  const today = new Date().toISOString().slice(0, 10);
  return t.status !== "done" && t.due_date != null && t.due_date < today;
}

export function ProjectDetail({ projectId }: { projectId: number }) {
  const { data, isLoading, mutate } = useSWR<{
    project: Project;
    tasks: TaskWithNames[];
  }>(`/api/projects/${projectId}`, fetcher, { refreshInterval: 12000 });
  const { data: memberData } = useSWR<{ members: Member[] }>(
    "/api/members",
    fetcher
  );

  const [showForm, setShowForm] = useState(false);

  const project = data?.project;
  const tasks = data?.tasks ?? [];
  const members = memberData?.members ?? [];
  const done = tasks.filter((t) => t.status === "done").length;
  const percent = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);

  // 已完成任务按执行人分组，用于分段进度条；日期轴用创建日 → 最晚截止日
  const segMap = new Map<string, number>();
  for (const t of tasks) {
    if (t.status === "done" && t.assignee_name) {
      segMap.set(t.assignee_name, (segMap.get(t.assignee_name) ?? 0) + 1);
    }
  }
  const segments = [...segMap.entries()]
    .map(([name, d]) => ({ name, done: d }))
    .sort((a, b) => b.done - a.done || a.name.localeCompare(b.name));
  const dueDate = tasks.reduce<string | null>(
    (max, t) => (t.due_date && (!max || t.due_date > max) ? t.due_date : max),
    null
  );

  async function setProjectStatus(status: string) {
    const { ok, data } = await api(`/api/projects/${projectId}`, "PATCH", {
      status,
    });
    if (!ok) return toast(errText(data?.error), "err");
    toast("已更新项目状态", "ok");
    mutate();
  }

  async function reassign(task: TaskWithNames, assigneeId: number) {
    const { ok, data } = await api(`/api/tasks/${task.id}`, "PATCH", {
      assignee_id: assigneeId,
    });
    if (!ok) return toast(errText(data?.error, "改派失败"), "err");
    toast("已改派", "ok");
    mutate();
  }

  async function reopen(task: TaskWithNames) {
    const { ok, data } = await api(`/api/tasks/${task.id}`, "PATCH", {
      action: "reopen",
    });
    if (!ok) return toast(errText(data?.error), "err");
    toast("已撤回到待办", "ok");
    mutate();
  }

  async function delTask(task: TaskWithNames) {
    if (!confirm(`删除任务「${task.title}」？`)) return;
    const { ok } = await api(`/api/tasks/${task.id}`, "DELETE");
    if (!ok) return toast("删除失败", "err");
    toast("已删除", "ok");
    mutate();
  }

  return (
    <div>
      <Toaster />
      <Link
        href="/admin"
        className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-400 transition hover:text-neutral-700"
      >
        <ArrowLeft className="h-4 w-4" />
        返回项目列表
      </Link>

      {isLoading || !project ? (
        <div className="h-32 animate-pulse rounded-2xl bg-neutral-200/50" />
      ) : (
        <>
          <div className="card mb-5 p-5">
            <div className="mb-1.5 flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight">
                  {project.name}
                </h1>
                <StatusBadge status={project.status} />
              </div>
              <div className="shrink-0 text-right leading-none">
                <span
                  className={`text-2xl font-semibold tabular-nums ${
                    project.status === "done"
                      ? "text-green-600"
                      : "text-neutral-900"
                  }`}
                >
                  {percent}%
                </span>
                <div className="mt-0.5 text-[11px] text-neutral-400 tabular-nums">
                  {tasks.length === 0 ? "未开始" : `${done}/${tasks.length}`}
                </div>
              </div>
            </div>
            {project.description && (
              <p className="mb-4 text-sm text-neutral-500">
                {project.description}
              </p>
            )}
            <div className="mb-4">
              <SegmentedProgress
                segments={segments}
                total={tasks.length}
                pending={tasks.length - done}
                startDate={project.created_at.slice(0, 10)}
                dueDate={dueDate}
              />
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {project.status !== "done" ? (
                <button
                  onClick={() => setProjectStatus("done")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-green-700 transition hover:bg-green-100"
                >
                  <Check className="h-3.5 w-3.5" />
                  标记完成
                </button>
              ) : (
                <button
                  onClick={() => setProjectStatus("active")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-neutral-600 transition hover:bg-neutral-50"
                >
                  <Rotate className="h-3.5 w-3.5" />
                  恢复进行中
                </button>
              )}
              {project.status !== "archived" ? (
                <button
                  onClick={() => setProjectStatus("archived")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-neutral-500 transition hover:bg-neutral-50"
                >
                  <Archive className="h-3.5 w-3.5" />
                  归档
                </button>
              ) : (
                <button
                  onClick={() => setProjectStatus("active")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-neutral-600 transition hover:bg-neutral-50"
                >
                  <Rotate className="h-3.5 w-3.5" />
                  取消归档
                </button>
              )}
            </div>
          </div>

          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              任务{" "}
              <span className="text-neutral-300">·</span>{" "}
              <span className="text-neutral-400">{tasks.length}</span>
            </h2>
            <button
              onClick={() => setShowForm((s) => !s)}
              className="btn btn-accent btn-sm"
            >
              <Plus className="h-4 w-4" />
              {showForm ? "收起" : "新建任务"}
            </button>
          </div>

          {showForm && (
            <TaskForm
              projectId={projectId}
              members={members}
              onDone={() => {
                setShowForm(false);
                mutate();
              }}
            />
          )}

          {tasks.length === 0 && !showForm && (
            <div className="card flex flex-col items-center px-6 py-12 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
                <Plus className="h-6 w-6" />
              </span>
              <p className="text-sm text-neutral-500">
                还没有任务，建一条派给组员吧
              </p>
            </div>
          )}

          {GROUPS.map((g) => {
            const list = tasks.filter((t) => t.status === g.key);
            if (list.length === 0) return null;
            return (
              <section key={g.key} className="mb-5">
                <h3 className="mb-2 flex items-center gap-1.5 px-1 text-xs font-medium text-neutral-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${g.dot}`} />
                  {g.label} · {list.length}
                </h3>
                <div className="space-y-2.5">
                  {list.map((t) => {
                    const overdue = isOverdue(t);
                    const isDone = t.status === "done";
                    return (
                      <div
                        key={t.id}
                        className={`card p-3.5 ${
                          isDone ? "bg-neutral-50/60" : ""
                        } ${overdue ? "ring-1 ring-red-100" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                isDone
                                  ? "text-neutral-400 line-through decoration-neutral-300"
                                  : "text-neutral-900"
                              }`}
                            >
                              {t.title}
                            </p>
                            {t.description && (
                              <p className="mt-0.5 truncate text-xs text-neutral-400">
                                {t.description}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-center gap-2 text-xs text-neutral-400">
                              <span className="flex items-center gap-1">
                                <Avatar
                                  name={t.assignee_name ?? "?"}
                                  size="sm"
                                />
                                {t.assignee_name ?? "—"}
                              </span>
                              {t.due_date && (
                                <span
                                  className={
                                    overdue ? "text-red-500" : "text-neutral-400"
                                  }
                                >
                                  {overdue ? "逾期 " : "截止 "}
                                  {t.due_date}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 text-xs">
                            {!isDone ? (
                              <select
                                value={t.assignee_id ?? ""}
                                onChange={(e) =>
                                  reassign(t, Number(e.target.value))
                                }
                                className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs text-neutral-600 outline-none focus:border-accent-400"
                                title="改派"
                              >
                                {members.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <button
                                onClick={() => reopen(t)}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-neutral-500 transition hover:bg-neutral-100"
                                title="撤回到待办"
                              >
                                <Rotate className="h-3.5 w-3.5" />
                                撤回
                              </button>
                            )}
                            <button
                              onClick={() => delTask(t)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-red-400 transition hover:bg-red-50"
                              title="删除"
                            >
                              <Trash className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}

function TaskForm({
  projectId,
  members,
  onDone,
}: {
  projectId: number;
  members: Member[];
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [assignee, setAssignee] = useState<number | "">(members[0]?.id ?? "");
  const [due, setDue] = useState("");
  const [saving, setSaving] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !assignee) {
      toast("请填写标题并指定执行人", "err");
      return;
    }
    setSaving(true);
    const { ok, data } = await api("/api/tasks", "POST", {
      project_id: projectId,
      title,
      description: desc,
      assignee_id: assignee,
      due_date: due || undefined,
    });
    setSaving(false);
    if (!ok) {
      toast(errText(data?.error, "派单失败"), "err");
      return;
    }
    toast("任务已派出", "ok");
    setTitle("");
    setDesc("");
    setDue("");
    onDone();
  }

  return (
    <form onSubmit={submit} className="card animate-pop mb-5 p-4">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={40}
        placeholder="任务标题，如：写《赘婿》第3集剧本"
        className="input mb-2"
      />
      <input
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        maxLength={300}
        placeholder="说明（可选）"
        className="input mb-3"
      />
      <div className="mb-3 flex flex-wrap gap-3">
        <label className="flex items-center gap-1.5 text-xs text-neutral-500">
          派给
          <select
            value={assignee}
            onChange={(e) => setAssignee(Number(e.target.value))}
            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-sm text-neutral-700 outline-none focus:border-accent-400"
          >
            {members.length === 0 && <option value="">无成员</option>}
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-xs text-neutral-500">
          截止
          <input
            type="date"
            value={due}
            min={today}
            onChange={(e) => setDue(e.target.value)}
            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-sm text-neutral-700 outline-none focus:border-accent-400"
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={saving}
        className="btn btn-accent btn-sm"
      >
        <Plus className="h-4 w-4" />
        {saving ? "派单中…" : "建任务并派单"}
      </button>
    </form>
  );
}
