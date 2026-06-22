"use client";

import { useEffect, useState } from "react";

type ToastItem = { id: number; text: string; kind: "ok" | "err" };

let push: ((text: string, kind: "ok" | "err") => void) | null = null;

export function toast(text: string, kind: "ok" | "err" = "ok") {
  push?.(text, kind);
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    push = (text, kind) => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s, { id, text, kind }]);
      setTimeout(() => {
        setItems((s) => s.filter((t) => t.id !== id));
      }, 2600);
    };
    return () => {
      push = null;
    };
  }, []);

  return (
    <div className="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          className={`animate-pop rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
            t.kind === "ok" ? "bg-ink" : "bg-red-500"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
