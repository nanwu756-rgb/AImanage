"use client";

import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/fetcher";
import { Avatar } from "@/components/Avatar";
import { Film, Grid, ListChecks, LogOut } from "@/components/icons";
import type { Member } from "@/lib/types";

export function TopBar({ member }: { member: Member }) {
  const router = useRouter();
  const pathname = usePathname();
  const isOwner = member.role === "owner";

  async function logout() {
    await api("/api/session", "DELETE");
    router.replace("/");
    router.refresh();
  }

  const links = [
    { href: "/overview", label: "总览", icon: Grid },
    isOwner
      ? { href: "/admin", label: "管理", icon: ListChecks }
      : { href: "/me", label: "我的任务", icon: ListChecks },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <Link
            href="/overview"
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 font-semibold"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-white">
              <Film className="h-4 w-4" />
            </span>
            <span className="hidden text-[15px] sm:inline">短剧进度板</span>
          </Link>
          <nav className="ml-1 flex items-center gap-0.5 text-sm">
            {links.map((l) => {
              const active =
                pathname === l.href || pathname.startsWith(l.href + "/");
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
                    active
                      ? "bg-accent-50 text-accent-700"
                      : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2">
            <Avatar name={member.name} size="sm" />
            <span className="text-sm text-neutral-700">{member.name}</span>
          </div>
          <button
            onClick={logout}
            title="退出"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
