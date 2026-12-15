"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useStore } from "./store";
import { WorkEditor } from "./work-editor";

export function WorkDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { items } = useStore();
  const item = items.find((row) => row.id === id);
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const [mounted, setMounted] = useState(false);
  closeRef.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function focusable() {
      return [...node!.querySelectorAll<HTMLElement>("button, [href], input, select, textarea")].filter(
        (element) => !element.hasAttribute("disabled") && element.tabIndex !== -1,
      );
    }

    node.querySelector<HTMLElement>("input")?.focus() ?? focusable()[0]?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:p-8" onMouseDown={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={item ? `Edit ${item.title}` : "Edit request"}
        className="dialog-enter my-auto w-full max-w-5xl rounded-2xl border border-line bg-paper shadow-card"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-t-2xl border-b border-line bg-paper/95 px-5 py-3 backdrop-blur-sm">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Request form</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line bg-card p-2 text-ink transition duration-300 ease-out hover:border-copper/40"
            aria-label="Close form"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-5 py-5 sm:px-6">
          {item ? <WorkEditor item={item} /> : <p className="text-sm text-muted">This request is not on the board.</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
