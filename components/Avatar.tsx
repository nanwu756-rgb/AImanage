// 由名字确定性生成配色的头像，让"谁负责"一眼可辨
import { paletteFor } from "@/lib/colors";

function initials(name: string) {
  const n = name.trim();
  return n.length <= 2 ? n : n.slice(0, 2);
}

export function Avatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const c = paletteFor(name);
  const dim =
    size === "sm" ? "h-6 w-6 text-[10px]" : size === "lg" ? "h-11 w-11 text-sm" : "h-8 w-8 text-xs";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${dim}`}
      style={{ backgroundColor: c.bg, color: c.fg }}
      title={name}
    >
      {initials(name)}
    </span>
  );
}
