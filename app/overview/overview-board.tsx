"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { SegmentedProgress } from "@/components/SegmentedProgress";
import { StatusBadge } from "@/components/StatusBadge";
import { Toaster } from "@/components/Toast";
import { Plus, Film } from "@/components/icons";
import type { ProjectWithProgress } from "@/lib/types";

export function OverviewBoard({ isOwner }: { isOwner: boolean }) {
  const { data, isLoading } = useSWR<{ projects: ProjectWithProgress[] }>(
    "/api/projects",
    fetcher,
    { refreshInterval: 12000 }
  );

  const projects = data?.projects ?? [];
  const activeCount = projects.filter((p) => p.status === "active").length;
  const doneCount = projects.filter((p) => p.status === "done").length;
  const overdueCount = projects.filter((p) => p.has_overdue).length;

  return (
    <div>
      <Toaster />
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">进度总览</h1>
          <p className="mt-0.5 text-sm text-neutral-400">
            整体到哪了，谁卡住了，一眼看清
          </p>
        </div>
        {isOwner && (
          <Link href="/admin" className="btn btn-accent btn-sm">
            <Plus className="h-4 w-4" />
            新项目
          </Link>
        )}
      </div>

      {/* 概览统计条 */}
      {projects.length > 0 && (
        <div className="mb-5 grid grid-cols-3 gap-3">
          <Stat label="进行中" value={activeCount} tone="accent" />
          <Stat label="已完成" value={doneCount} tone="green" />
          <Stat label="有逾期" value={overdueCount} tone="red" />
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[88px] animate-pulse rounded-2xl bg-neutral-200/50"
            />
          ))}
        </div>
      )}

      {!isLoading && projects.length === 0 && (
        <EmptyState isOwner={isOwner} />
      )}

      <div className="space-y-3">
        {projects.map((p) => {
          const isDone = p.status === "done";
          const card = (
            <div
              className={`card group p-4 transition ${
                isOwner ? "hover:-translate-y-0.5 hover:shadow-lg" : ""
              } ${isDone ? "bg-neutral-50/60" : ""}`}
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    className={`truncate text-[15px] font-medium ${
                      isDone ? "text-neutral-400" : "text-neutral-900"
                    }`}
                  >
                    {p.name}
                  </span>
                  <StatusBadge status={p.status} />
                  {p.has_overdue && (
                    <span className="chip bg-red-50 text-red-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                      有逾期
                    </span>
                  )}
                </div>
                <div className="shrink-0 text-right leading-none">
                  <span
                    className={`text-lg font-semibold tabular-nums ${
                      isDone ? "text-green-600" : "text-neutral-900"
                    }`}
                  >
                    {p.percent}%
                  </span>
                  <div className="mt-0.5 text-[11px] text-neutral-400 tabular-nums">
                    {p.total === 0 ? "未开始" : `${p.done}/${p.total}`}
                  </div>
                </div>
              </div>
              <SegmentedProgress
                segments={p.segments}
                total={p.total}
                pending={p.pending}
                startDate={p.start_date}
                dueDate={p.due_date}
              />
            </div>
          );

          return isOwner ? (
            <Link key={p.id} href={`/admin/projects/${p.id}`} className="block">
              {card}
            </Link>
          ) : (
            <div key={p.id}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "accent" | "green" | "red";
}) {
  const color =
    tone === "accent"
      ? "text-accent-600"
      : tone === "green"
        ? "text-green-600"
        : value > 0
          ? "text-red-500"
          : "text-neutral-300";
  return (
    <div className="card px-4 py-3">
      <div className={`text-2xl font-semibold tabular-nums ${color}`}>
        {value}
      </div>
      <div className="mt-0.5 text-xs text-neutral-400">{label}</div>
    </div>
  );
}

function EmptyState({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
        <Film className="h-6 w-6" />
      </span>
      <p className="text-sm text-neutral-500">还没有项目</p>
      {isOwner && (
        <Link href="/admin" className="btn btn-accent btn-sm mt-4">
          <Plus className="h-4 w-4" />
          去新建一个
        </Link>
      )}
    </div>
  );
}
