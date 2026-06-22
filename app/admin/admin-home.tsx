"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { api, errText, fetcher } from "@/lib/fetcher";
import { SegmentedProgress } from "@/components/SegmentedProgress";
import { StatusBadge, RoleBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { Toaster, toast } from "@/components/Toast";
import { Grid, Users, Plus, Film } from "@/components/icons";
import type { Member, ProjectWithProgress } from "@/lib/types";

export function AdminHome() {
  const [tab, setTab] = useState<"projects" | "members">("projects");

  return (
    <div>
      <Toaster />
      <div className="mb-5">
        <h1 className="text-xl font-semibold tracking-tight">管理</h1>
        <p className="mt-0.5 text-sm text-neutral-400">建项目、派任务、管成员</p>
      </div>

      <div className="mb-5 inline-flex items-center gap-1 rounded-xl bg-neutral-200/60 p-1 text-sm">
        <TabBtn active={tab === "projects"} onClick={() => setTab("projects")}>
          <Grid className="h-4 w-4" /> 项目
        </TabBtn>
        <TabBtn active={tab === "members"} onClick={() => setTab("members")}>
          <Users className="h-4 w-4" /> 成员
        </TabBtn>
      </div>

      {tab === "projects" ? <ProjectsPanel /> : <MembersPanel />}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 font-medium transition ${
        active
          ? "bg-white text-neutral-900 shadow-sm"
          : "text-neutral-500 hover:text-neutral-700"
      }`}
    >
      {children}
    </button>
  );
}

function ProjectsPanel() {
  const { data, isLoading, mutate } = useSWR<{ projects: ProjectWithProgress[] }>(
    "/api/projects",
    fetcher,
    { refreshInterval: 12000 }
  );
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const projects = data?.projects ?? [];

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    const { ok, data } = await api("/api/projects", "POST", {
      name,
      description: desc,
    });
    setCreating(false);
    if (!ok) {
      toast(errText(data?.error, "创建失败，请重试"), "err");
      return;
    }
    setName("");
    setDesc("");
    toast("项目已创建", "ok");
    mutate();
  }

  return (
    <div>
      <form onSubmit={create} className="card mb-6 p-4">
        <h2 className="mb-3 flex items-center gap-1.5 text-sm font-medium">
          <Plus className="h-4 w-4 text-accent-600" />
          新建短剧项目
        </h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          placeholder="项目名称，如《赘婿归来》第3季"
          className="input mb-2"
        />
        <input
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          maxLength={200}
          placeholder="简要说明（可选）"
          className="input mb-3"
        />
        <button
          type="submit"
          disabled={!name.trim() || creating}
          className="btn btn-accent btn-sm"
        >
          {creating ? "创建中…" : "创建项目"}
        </button>
      </form>

      {isLoading && (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-[88px] animate-pulse rounded-2xl bg-neutral-200/50"
            />
          ))}
        </div>
      )}

      {!isLoading && projects.length === 0 && (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
            <Film className="h-6 w-6" />
          </span>
          <p className="text-sm text-neutral-500">还没有项目，建一个开始吧</p>
        </div>
      )}

      <div className="space-y-3">
        {projects.map((p) => {
          const isDone = p.status === "done";
          return (
            <Link
              key={p.id}
              href={`/admin/projects/${p.id}`}
              className={`card group block p-4 transition hover:-translate-y-0.5 hover:shadow-lg ${
                isDone ? "bg-neutral-50/60" : ""
              }`}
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
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function MembersPanel() {
  const { data, isLoading, mutate } = useSWR<{ members: Member[] }>(
    "/api/members?all=1",
    fetcher
  );
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  const members = (data?.members ?? []).filter((m) => m.is_active === 1);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    const { ok, data } = await api("/api/members", "POST", { name });
    setAdding(false);
    if (!ok) {
      toast(errText(data?.error, "添加失败"), "err");
      return;
    }
    setName("");
    toast("成员已添加", "ok");
    mutate();
  }

  async function toggleRole(m: Member) {
    const next = m.role === "owner" ? "member" : "owner";
    const { ok, data } = await api(`/api/members/${m.id}`, "PATCH", {
      role: next,
    });
    if (!ok) {
      toast(errText(data?.error, "修改失败"), "err");
      return;
    }
    toast("已更新角色", "ok");
    mutate();
  }

  async function remove(m: Member) {
    if (!confirm(`移除成员「${m.name}」？历史任务归属会保留。`)) return;
    const { ok, data } = await api(`/api/members/${m.id}`, "DELETE");
    if (!ok) {
      toast(errText(data?.error, "移除失败"), "err");
      return;
    }
    toast("已移除", "ok");
    mutate();
  }

  return (
    <div>
      <form onSubmit={add} className="card mb-6 flex gap-2 p-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={12}
          placeholder="成员名字，如 小A"
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={!name.trim() || adding}
          className="btn btn-accent btn-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          添加
        </button>
      </form>

      {isLoading && (
        <div className="h-14 animate-pulse rounded-2xl bg-neutral-200/50" />
      )}

      <div className="space-y-2.5">
        {members.map((m) => (
          <div
            key={m.id}
            className="card flex items-center justify-between p-3.5"
          >
            <div className="flex items-center gap-2.5">
              <Avatar name={m.name} size="md" />
              <span className="text-sm font-medium text-neutral-900">
                {m.name}
              </span>
              <RoleBadge role={m.role} />
            </div>
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => toggleRole(m)}
                className="rounded-lg px-2.5 py-1.5 text-neutral-500 transition hover:bg-neutral-100"
              >
                {m.role === "owner" ? "降为成员" : "升为负责人"}
              </button>
              <button
                onClick={() => remove(m)}
                className="rounded-lg px-2.5 py-1.5 text-red-400 transition hover:bg-red-50"
              >
                移除
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
