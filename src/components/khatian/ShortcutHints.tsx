"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Keyboard } from "lucide-react";

const HINTS: { keys: string; label: string }[] = [
  { keys: "Alt + L", label: "লাইট / ডার্ক মোড" },
  { keys: "Alt + N", label: "নতুন মালিক" },
  { keys: "Alt + Shift + N", label: "নতুন খতিয়ান" },
  { keys: "Ctrl + S", label: "সংরক্ষণ" },
  { keys: "Ctrl + O", label: "লাইব্রেরি খুলুন" },
  { keys: "Ctrl + Enter", label: "ফলাফল হিসাব" },
  { keys: "Ctrl + Z / Ctrl + Y", label: "আগে / পরে" },
  { keys: "Esc", label: "পপআপ বন্ধ" },
];

export function ShortcutHints({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setPopoverPosition(null);
      return;
    }
    const onDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      const popover = popoverRef.current;
      if (!trigger || !popover) return;

      const padding = 8;
      const gap = 8;
      const maxHeight = Math.max(40, window.innerHeight - padding * 2);
      const height = Math.min(popover.scrollHeight, maxHeight);
      const width = Math.min(popover.scrollWidth, window.innerWidth - padding * 2);
      const below = trigger.bottom + gap;
      const above = trigger.top - gap - height;
      const top =
        below + height <= window.innerHeight - padding
          ? below
          : above >= padding
            ? above
            : Math.max(padding, Math.min(below, window.innerHeight - padding - height));
      const left = Math.max(
        padding,
        Math.min(trigger.left + trigger.width / 2 - width / 2, window.innerWidth - padding - width),
      );

      setPopoverPosition({ top, left, maxHeight });
    };

    const frame = window.requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="কীবোর্ড শর্টকাট দেখুন"
        title="কীবোর্ড শর্টকাট · Ctrl+Z / Ctrl+Y"
        className={`inline-flex h-10 w-10 items-center justify-center gap-1 rounded-xl border border-gray-300 bg-white/70 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-white/10 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white ${
          compact ? "p-0" : "px-2"
        }`}
      >
        <Keyboard size={14} />
        <kbd className="rounded border border-white/15 bg-white/10 px-1 font-mono text-[10px]">?</kbd>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            onPointerDown={(event) => event.stopPropagation()}
            className="header-dropdown-enter fixed z-[60] w-64 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-gray-200 bg-white p-3 text-gray-900 shadow-2xl shadow-slate-900/15 dark:border-white/10 dark:bg-gray-900 dark:text-white dark:shadow-black/40"
            style={
              popoverPosition
                ? {
                    top: popoverPosition.top,
                    left: popoverPosition.left,
                    maxHeight: popoverPosition.maxHeight,
                  }
                : { visibility: "hidden" }
            }
          >
            <p className="mb-2 text-center text-xs font-semibold text-gray-800 dark:text-gray-100">কীবোর্ড শর্টকাট</p>
            <ul className="space-y-1.5">
              {HINTS.map((h) => (
                <li key={h.keys} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-gray-700 dark:text-gray-300">{h.label}</span>
                  <kbd className="shrink-0 rounded border border-gray-200 bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-800 dark:border-white/10 dark:bg-white/5 dark:text-gray-100">
                    {h.keys}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}
