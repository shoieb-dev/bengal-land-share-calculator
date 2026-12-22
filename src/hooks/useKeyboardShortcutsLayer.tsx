"use client";

import { useMemo } from "react";
import { useKeyboardShortcuts, type KeyboardShortcut } from "./useKeyboardShortcuts";

export type KhatiyanShortcutAction =
  | "new-owner"
  | "new-khatiyan"
  | "save"
  | "open-library"
  | "calculate"
  | "undo"
  | "redo"
  | "close-modals"
  | "toggle-theme";

function dispatchShortcut(action: KhatiyanShortcutAction) {
  window.dispatchEvent(new CustomEvent<string>("khatiyan-shortcut", { detail: action }));
}

export function KeyboardShortcutsLayer() {
  const shortcuts: KeyboardShortcut[] = useMemo(
    () => [
      // Navigation
      {
        key: "Escape",
        description: "খোলা উইন্ডো বন্ধ করুন এবং ফর্ম মোড বাতিল করুন",
        action: () => dispatchShortcut("close-modals"),
      },

      // Fast navigation
      {
        altKey: true,
        key: "N",
        description: "নতুন খতিয়ান (New Khatiyan)",
        action: () => dispatchShortcut("new-khatiyan"),
      },
      {
        altKey: true,
        shiftKey: true,
        key: "N",
        description: "নতুন খতিয়ান (New Khatiyan)",
        action: () => dispatchShortcut("new-khatiyan"),
      },
      {
        altKey: true,
        key: "L",
        description: "লাইট / ডার্ক মোড পরিবর্তন",
        action: () => dispatchShortcut("toggle-theme"),
      },
      {
        ctrlKey: true,
        key: "S",
        description: "সেভ (Save)",
        action: () => dispatchShortcut("save"),
      },
      {
        ctrlKey: true,
        key: "Enter",
        description: "ফলাফল হিসাব (Calculate)",
        action: () => dispatchShortcut("calculate"),
      },
      {
        ctrlKey: true,
        key: "O",
        description: "খতিয়ান খুলুন (Open Khatiyan)",
        action: () => dispatchShortcut("open-library"),
      },
      {
        ctrlKey: true,
        key: "Z",
        description: "আগের অবস্থা (Undo)",
        action: () => dispatchShortcut("undo"),
      },
      {
        ctrlKey: true,
        key: "Y",
        description: "পরের অবস্থা (Redo)",
        action: () => dispatchShortcut("redo"),
      },
      {
        ctrlKey: true,
        shiftKey: true,
        key: "Z",
        description: "পরের অবস্থা (Redo)",
        action: () => dispatchShortcut("redo"),
      },
    ],
    [],
  );

  useKeyboardShortcuts(shortcuts);

  return null;
}
