// 共享调色板：头像底色/字色 与 分段进度条的实色用同一套，保证"同一个人=同一种颜色"
export const PALETTE = [
  { bg: "#eef2ff", fg: "#4f46e5", solid: "#6366f1" }, // indigo
  { bg: "#ecfdf5", fg: "#059669", solid: "#10b981" }, // emerald
  { bg: "#fff7ed", fg: "#ea580c", solid: "#f97316" }, // orange
  { bg: "#fdf2f8", fg: "#db2777", solid: "#ec4899" }, // pink
  { bg: "#eff6ff", fg: "#2563eb", solid: "#3b82f6" }, // blue
  { bg: "#f5f3ff", fg: "#7c3aed", solid: "#8b5cf6" }, // violet
  { bg: "#fefce8", fg: "#ca8a04", solid: "#eab308" }, // yellow
  { bg: "#f0fdfa", fg: "#0d9488", solid: "#14b8a6" }, // teal
];

export function paletteFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
