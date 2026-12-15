"use client";

import { useEffect, useState } from "react";
import type { ItemType } from "@/lib/types";
import { TYPE_STYLE } from "@/lib/type-style";

function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 720);
      const eased = 1 - (1 - t) ** 3;
      setShown(Math.round(value * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown}</>;
}

export function Metrics({
  figures,
}: {
  figures: { label: string; value: number; note: string; tone?: ItemType }[];
}) {
  return (
    <div className="grid overflow-hidden rounded-2xl border border-line bg-card shadow-card sm:grid-cols-2 lg:grid-cols-4">
      {figures.map((figure, index) => (
        <div
          key={figure.label}
          className={`border-t-[3px] px-5 py-4 transition duration-300 ease-out hover:bg-paper ${
            index % 2 === 1 ? "sm:border-l sm:border-l-line" : ""
          } ${index > 0 ? "lg:border-l lg:border-l-line" : ""}`}
          style={{ borderTopColor: figure.tone ? TYPE_STYLE[figure.tone].hex : "rgba(17, 39, 33, 0.18)" }}
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{figure.label}</p>
          <p className="mt-2 font-display text-4xl tracking-tight">
            <Count value={figure.value} />
          </p>
          <p className="mt-1 text-sm text-muted">{figure.note}</p>
        </div>
      ))}
    </div>
  );
}
