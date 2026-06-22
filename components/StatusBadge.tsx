const MAP: Record<string, { label: string; cls: string; dot: string }> = {
  active: {
    label: "进行中",
    cls: "bg-accent-50 text-accent-700",
    dot: "bg-accent-500",
  },
  done: {
    label: "已完成",
    cls: "bg-green-50 text-green-700",
    dot: "bg-green-500",
  },
  archived: {
    label: "已归档",
    cls: "bg-neutral-100 text-neutral-500",
    dot: "bg-neutral-400",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const s = MAP[status] ?? MAP.active;
  return (
    <span className={`chip ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  return role === "owner" ? (
    <span className="chip bg-amber-100 text-amber-700">负责人</span>
  ) : (
    <span className="chip bg-neutral-100 text-neutral-500">成员</span>
  );
}
