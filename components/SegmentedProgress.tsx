import { paletteFor } from "@/lib/colors";
import type { ProgressSegment } from "@/lib/types";

const fmt = (d: string) => d.slice(5); // YYYY-MM-DD -> MM-DD

export function SegmentedProgress({
  segments,
  total,
  pending,
  startDate,
  dueDate,
}: {
  segments: ProgressSegment[];
  total: number;
  pending: number;
  startDate: string;
  dueDate: string | null;
}) {
  const start = startDate;
  const end = dueDate && dueDate > start ? dueDate : null;
  const today = new Date().toISOString().slice(0, 10);

  let todayPct: number | null = null;
  if (end) {
    const s = Date.parse(start);
    const e = Date.parse(end);
    const t = Date.parse(today);
    todayPct = Math.max(0, Math.min(100, ((t - s) / (e - s)) * 100));
  }

  return (
    <div>
      {/* 顶部日期轴 */}
      <div className="relative mb-1.5 h-3.5 select-none text-[10px] leading-none text-neutral-400">
        {end ? (
          <>
            <span className="absolute left-0 top-0 tabular-nums">
              {fmt(start)}
            </span>
            {todayPct != null && todayPct > 6 && todayPct < 94 && (
              <span
                className="absolute top-0 -translate-x-1/2 font-medium text-neutral-700"
                style={{ left: `${todayPct}%` }}
              >
                今天
              </span>
            )}
            <span className="absolute right-0 top-0 tabular-nums">
              {fmt(end)}
            </span>
          </>
        ) : (
          <span className="absolute left-0 top-0 tabular-nums">
            开始 {fmt(start)}
          </span>
        )}
      </div>

      {/* 分段进度条：每个人一段颜色 */}
      <div className="relative">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-200/70">
          {segments.map((s) => (
            <div
              key={s.name}
              title={`${s.name} 完成 ${s.done}`}
              className="h-full"
              style={{
                width: `${(s.done / total) * 100}%`,
                background: paletteFor(s.name).solid,
                boxShadow: "inset -1.5px 0 0 #fff",
              }}
            />
          ))}
        </div>
        {todayPct != null && (
          <div
            className="pointer-events-none absolute -top-0.5 h-4 w-px bg-neutral-900/45"
            style={{ left: `${todayPct}%` }}
          />
        )}
      </div>

      {/* 图例：交叉列出每个人完成数 + 待办 */}
      {(segments.length > 0 || pending > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500">
          {segments.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: paletteFor(s.name).solid }}
              />
              {s.name}
              <span className="tabular-nums text-neutral-400">{s.done}</span>
            </span>
          ))}
          {pending > 0 && (
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-neutral-300" />
              待办
              <span className="tabular-nums text-neutral-400">{pending}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
