"use client";

import { Calculator, FileChartColumn, Map, Menu, Moon, Redo2, Sun, Undo2 } from "lucide-react";
import Image from "next/image";
import { ReactNode, useEffect, useState } from "react";
import { ShortcutHints } from "../ShortcutHints";
import CloudSyncPanel, { type CloudSyncStatus } from "./CloudSyncPanel";
import { Dropdown, HeaderButton, IconButton } from "./HeaderComponents";

interface HeaderProps {
  libraryCount: number;
  activeSection: "khatian" | "dag-analysis" | "reports";
  theme: "light" | "dark";
  onSectionChange: (section: "khatian" | "dag-analysis" | "reports") => void;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTemplate: () => void;
  onOpenComplexTemplate: () => void;
  onOpenReverseConverter: () => void;
  onNewWorkspace: () => void;
  onOpenLibrary: () => void;
  onOpenDagAnalysis: () => void;
  lastSaved: Date | null;
  isSaving: boolean;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onSyncStateChange: (status: CloudSyncStatus, lastSync: string | null) => void;
}

interface MenuActionProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  badge?: ReactNode;
}

function MenuAction({ label, icon, onClick, disabled = false, badge }: MenuActionProps) {
  return (
    <HeaderButton
      menuItem
      icon={icon}
      onClick={onClick}
      disabled={disabled}
      badge={badge}
      labelClassName="inline"
      className="h-10 w-full justify-start px-3 text-left"
    >
      {label}
    </HeaderButton>
  );
}

export default function Header({
  activeSection,
  theme,
  onSectionChange,
  onToggleSidebar,
  onToggleTheme,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  lastSaved,
  isSaving,
  autoSaveEnabled,
  onToggleAutoSave,
  onSyncStateChange,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 4);
      setIsCompact((compact) => (compact ? scrollY >= 12 : scrollY > 36));
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  return (
    <header
      className={`print-hide print:hidden sticky top-0 z-30 mb-10 border-b border-sky-200/60 px-3 text-slate-900 transition-all duration-200 dark:border-white/10 dark:text-slate-50 md:px-6 ${
        isCompact ? "bg-white/95 py-1.5 dark:bg-slate-950/90" : "bg-white/15 pt-5 py-2.5 dark:bg-slate-950/10"
      } ${
        isScrolled
          ? "shadow-xl shadow-slate-900/10 dark:shadow-black/40"
          : "shadow-md shadow-slate-900/5 dark:shadow-black/20"
      }`}
    >
      <div className="relative flex min-h-10 items-center gap-2 print-hide">
        <div
          className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden rounded-xl border border-slate-300/80 bg-white/85 px-2 py-1 text-slate-900 shadow-md shadow-slate-900/10 backdrop-blur-md transition-all duration-200 sm:px-3 md:flex-none dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-50 dark:shadow-black/20"
          aria-label="খতিয়ান হিসাব"
        >
          <Image
            src="/logo.png"
            alt="logo"
            width={384}
            height={256}
            priority
            aria-hidden="true"
            className={`shrink-0 w-auto object-contain object-left transition-all duration-200 ${
              isCompact ? "h-8 sm:h-9" : "h-11 sm:h-12"
            }`}
          />
          <Image
            src="/logo-light.png"
            alt="Khatian Pro"
            width={384}
            height={256}
            priority
            className={`min-w-0 rounded-lg w-auto object-contain object-left transition-all duration-200 dark:hidden ${
              isCompact ? "h-8 sm:h-9" : "h-11 sm:h-12"
            }`}
          />
          <Image
            src="/logo-dark.png"
            alt="Khatian Pro"
            width={384}
            height={256}
            priority
            className={`hidden min-w-0 rounded-lg w-auto object-contain object-left transition-all duration-200 dark:block ${
              isCompact ? "h-8 sm:h-9" : "h-11 sm:h-12"
            }`}
          />
        </div>

        <span aria-hidden="true" className="hidden h-6 w-px bg-gray-200 dark:bg-white/10 md:block" />

        <button
          type="button"
          onClick={onToggleSidebar}
          title="সাব-মেনু খুলুন"
          aria-label="সাব-মেনু খুলুন"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300/80 bg-white/80 text-slate-700 shadow-sm md:hidden dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200"
        >
          <Menu size={19} />
        </button>

        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden min-w-0 items-center gap-1 rounded-xl border border-slate-300/80 bg-white/80 p-1.5 text-slate-900 shadow-md shadow-slate-900/10 backdrop-blur-md transition-all duration-200 md:flex dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-50 dark:shadow-black/20"
        >
          {(
            [
              ["khatian", "খতিয়ান হিসাব", <Calculator size={17} />],
              ["dag-analysis", "দাগ বিশ্লেষণ", <Map size={17} />],
              ["reports", "রিপোর্ট", <FileChartColumn size={17} />],
            ] as const
          ).map(([section, label, icon]) => {
            const active = activeSection === section;
            return (
              <button
                key={section}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onSectionChange(section)}
                className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 ${
                  active
                    ? section === "khatian"
                      ? "bg-linear-to-r from-emerald-500 to-[#0f766e] text-white shadow-lg shadow-[#0f766e]/25 ring-1 ring-[#5eead4]/50 focus-visible:ring-emerald-400"
                      : section === "dag-analysis"
                        ? "bg-linear-to-r from-sky-500 to-[#0369a1] text-white shadow-lg shadow-sky-700/25 ring-1 ring-sky-300/50 focus-visible:ring-sky-400"
                        : "bg-linear-to-r from-amber-500 to-[#b45309] text-white shadow-lg shadow-amber-700/25 ring-1 ring-amber-300/50 focus-visible:ring-amber-400"
                    : "text-slate-700 hover:bg-slate-100 focus-visible:ring-[#14b8a6] dark:text-slate-200 dark:hover:bg-white/10"
                }`}
              >
                {icon}
                <span className="whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-1 rounded-xl border border-slate-300/80 bg-white/80 px-2 py-1.5 text-slate-900 shadow-md shadow-slate-900/10 backdrop-blur-md transition-all duration-200 md:flex dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-50 dark:shadow-black/20">
          <IconButton
            icon={<Undo2 size={18} />}
            label="আগের অবস্থায় ফিরুন (Ctrl+Z)"
            onClick={onUndo}
            disabled={!canUndo}
          />
          <IconButton
            icon={<Redo2 size={18} />}
            label="পরের অবস্থায় যান (Ctrl+Y)"
            onClick={onRedo}
            disabled={!canRedo}
          />
          <ShortcutHints compact />
        </div>

        <span aria-hidden="true" className="hidden h-6 w-px bg-gray-200 dark:bg-white/10 md:block" />

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <IconButton
            icon={theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            label={theme === "dark" ? "লাইট মোডে যান" : "ডার্ক মোডে যান"}
            onClick={onToggleTheme}
            className="border border-slate-300/80 bg-white/80 dark:border-white/10 dark:bg-slate-900/75"
          />
          <div className="md:hidden">
            <Dropdown
              ariaLabel="প্রধান মেনু"
              triggerTitle="মেনু খুলুন"
              className="static"
              trigger={<Menu size={19} />}
              triggerClassName="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-slate-700 shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
              menuClassName="left-0 right-0 top-full mt-2 max-h-[calc(100vh-5rem)] w-auto overflow-y-auto"
            >
              <div role="none" className="space-y-0.5">
                <MenuAction
                  label="খতিয়ান হিসাব"
                  icon={<Calculator size={16} />}
                  onClick={() => onSectionChange("khatian")}
                />
                <MenuAction
                  label="দাগ বিশ্লেষণ"
                  icon={<Map size={16} />}
                  onClick={() => onSectionChange("dag-analysis")}
                />
                <MenuAction
                  label="রিপোর্ট"
                  icon={<FileChartColumn size={16} />}
                  onClick={() => onSectionChange("reports")}
                />
                <div role="separator" className="my-1 border-t border-gray-200 dark:border-white/10" />
                <MenuAction
                  label="আগের অবস্থায় ফিরুন (Ctrl+Z)"
                  icon={<Undo2 size={16} />}
                  onClick={onUndo}
                  disabled={!canUndo}
                />
                <MenuAction
                  label="পরের অবস্থায় যান (Ctrl+Y)"
                  icon={<Redo2 size={16} />}
                  onClick={onRedo}
                  disabled={!canRedo}
                />
                <div
                  role="none"
                  className="flex min-h-10 items-center gap-2 px-2 text-sm text-gray-600 dark:text-gray-300"
                >
                  <ShortcutHints compact />
                  <span>কীবোর্ড শর্টকাট</span>
                </div>
              </div>
            </Dropdown>
          </div>
          <CloudSyncPanel
            lastSaved={lastSaved}
            isSaving={isSaving}
            autoSaveEnabled={autoSaveEnabled}
            onToggleAutoSave={onToggleAutoSave}
            onSyncStateChange={onSyncStateChange}
          />
        </div>
      </div>
    </header>
  );
}
