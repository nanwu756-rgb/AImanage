"use client";

import { useState } from "react";
import useSWR from "swr";
import { api, errText, fetcher } from "@/lib/fetcher";
import { Toaster, toast } from "@/components/Toast";
import { Avatar } from "@/components/Avatar";
import { Check, Clock, Inbox, Send } from "@/components/icons";
import type { TaskWithNames } from "@/lib/types";

function isOverdue(t: TaskWithNames) {
  const today = new Date().toISOString().slice(0, 10);
  return t.status !== "done" && t.due_date != null && t.due_date < today;
}

function dueLabel(t: TaskWithNames) {
  if (!t.due_date) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (t.due_date < today) return `逾期 ${t.due_date}`;
  if (t.due_date === today) return "今天截止";
  return `截止 ${t.due_date}`;
}

export function MyTasks({ memberName }: { memberName: string }) {
  const { data, isLoading, mutate } = useSWR<{ tasks: TaskWithNames[] }>(
    "/api/tasks?mine=1",
    fetcher,
    { refreshInterval: 12000 }
  );
  const [confirmTask, setConfirmTask] = useState<TaskWithNames | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const tasks = data?.tasks ?? [];
  const pending = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");

  async function doSubmit(task: TaskWithNames) {
    setSubmitting(true);
    const { ok, data } = await api(`/api/tasks/${task.id}/submit`, "POST");
    setSubmitting(false);
    setConfirmTask(null);
    if (!ok) {
      toast(errText(data?.error, "提交失败，请重试"), "err");
      return;
    }
    toast("已提交 ✔", "ok");
    mutate();
  }

  return (
    <div>
      <Toaster />
      <div className="mb-5 flex items-center gap-3">
        <Avatar name={memberName} size="lg" />
        <div>
          <h1 className="text-xl font-semibold tracking-tight">我的任务</h1>
          <p className="mt-0.5 text-sm text-neutral-400">
            {pending.length > 0
              ? `还有 ${pending.length} 项待提交`
              : "都交齐了，干得漂亮"}
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-2xl bg-neutral-200/50"
            />
          ))}
        </div>
      )}

      {!isLoading && tasks.length === 0 && (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
            <Inbox className="h-6 w-6" />
          </span>
          <p className="text-sm text-neutral-500">
            当前没有派给你的任务 🎉
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 flex items-center gap-1.5 px-1 text-xs font-medium text-neutral-400">
            <Clock className="h-3.5 w-3.5" />
            待办 · {pending.length}
          </h2>
          <div className="space-y-2.5">
            {pending.map((t) => {
              const overdue = isOverdue(t);
              return (
                <div
                  key={t.id}
                  className={`card flex items-center justify-between gap-3 p-3.5 ${
                    overdue ? "ring-1 ring-red-100" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {t.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-neutral-500">
                        {t.project_name}
                      </span>
                      {t.due_date && (
                        <span
                          className={
                            overdue ? "text-red-500" : "text-neutral-400"
                          }
                        >
                          {dueLabel(t)}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setConfirmTask(t)}
                    className="btn btn-primary btn-sm shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    提交
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-center gap-1.5 px-1 text-xs font-medium text-neutral-400">
            <Check className="h-3.5 w-3.5" />
            已完成 · {done.length}
          </h2>
          <div className="space-y-2.5">
            {done.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-2xl border border-black/[0.04] bg-neutral-50/70 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-neutral-400 line-through decoration-neutral-300">
                    {t.title}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-300">
                    {t.project_name}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-xs text-green-600">
                  <Check className="h-3.5 w-3.5" />
                  已提交
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {confirmTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-6 backdrop-blur-sm"
          onClick={() => !submitting && setConfirmTask(null)}
        >
          <div
            className="card animate-pop w-full max-w-xs p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
              <Send className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-neutral-800">确认提交？</p>
            <p className="mt-1 text-xs text-neutral-400">
              提交后这条任务会标记为完成。
            </p>
            <p className="mt-2 truncate rounded-lg bg-neutral-50 px-2.5 py-1.5 text-xs text-neutral-500">
              {confirmTask.title}
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setConfirmTask(null)}
                disabled={submitting}
                className="btn btn-ghost btn-sm flex-1"
              >
                再想想
              </button>
              <button
                onClick={() => doSubmit(confirmTask)}
                disabled={submitting}
                className="btn btn-primary btn-sm flex-1"
              >
                {submitting ? "提交中…" : "确认提交"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
