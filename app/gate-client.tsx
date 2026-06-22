"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errText } from "@/lib/fetcher";
import { Toaster, toast } from "@/components/Toast";
import { Avatar } from "@/components/Avatar";
import { Film, Lock } from "@/components/icons";

type MiniMember = { id: number; name: string; role: string };

export function GateClient({
  hasSession,
  members,
}: {
  hasSession: boolean;
  members: MiniMember[];
}) {
  const router = useRouter();
  const [stage, setStage] = useState<"passcode" | "identity">(
    hasSession ? "identity" : "passcode"
  );
  const [memberList, setMemberList] = useState<MiniMember[]>(members);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitPasscode(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode.trim()) return;
    setLoading(true);
    setError("");
    const { ok } = await api("/api/auth", "POST", { passcode });
    if (!ok) {
      setError("团队口令不正确");
      setPasscode("");
      setLoading(false);
      return;
    }
    const res = await api("/api/members", "GET");
    setMemberList(res.data?.members ?? []);
    setStage("identity");
    setLoading(false);
  }

  async function chooseIdentity(id: number) {
    setLoading(true);
    const { ok, data } = await api("/api/session", "POST", { member_id: id });
    if (!ok) {
      toast(errText(data?.error, "网络异常，请重试"), "err");
      setLoading(false);
      return;
    }
    const role = memberList.find((m) => m.id === id)?.role;
    router.replace(role === "owner" ? "/admin" : "/me");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Toaster />
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-white shadow-lg shadow-black/10">
            <Film className="h-7 w-7" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">短剧进度板</h1>
          <p className="mt-1.5 text-sm text-neutral-400">
            {stage === "passcode" ? "输入团队口令进入" : "选择你的身份"}
          </p>
        </div>

        <div className="card animate-pop p-6">
          {stage === "passcode" ? (
            <form onSubmit={submitPasscode} className="space-y-3">
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  autoFocus
                  type="password"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setError("");
                  }}
                  placeholder="输入团队口令"
                  className={`input pl-10 ${
                    error ? "border-red-300 ring-4 ring-red-50" : ""
                  }`}
                />
              </div>
              {error && (
                <p className="px-1 text-sm text-red-500">{error}</p>
              )}
              <button
                type="submit"
                disabled={!passcode.trim() || loading}
                className="btn btn-primary w-full"
              >
                {loading ? "进入中…" : "进入"}
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap justify-center gap-2.5">
              {memberList.length === 0 && (
                <p className="py-4 text-sm text-neutral-400">
                  暂无成员，请联系负责人添加。
                </p>
              )}
              {memberList.map((m) => (
                <button
                  key={m.id}
                  onClick={() => chooseIdentity(m.id)}
                  disabled={loading}
                  className="group flex items-center gap-2 rounded-full border border-neutral-200 bg-white py-1.5 pl-1.5 pr-4 text-sm transition hover:border-accent-300 hover:bg-accent-50 disabled:opacity-50"
                >
                  <Avatar name={m.name} size="sm" />
                  <span className="text-neutral-800">{m.name}</span>
                  {m.role === "owner" && (
                    <span className="text-xs text-neutral-400">负责人</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-neutral-400">
          内部工具 · 5 人小队专用
        </p>
      </div>
    </main>
  );
}
