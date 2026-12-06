"use client";

import { ReactNode, useEffect, useState } from "react";
import {
  FilePlus2,
  FileText,
  ChevronDown,
  Layout,
  LibraryBig,
  Menu,
  Redo2,
  Scale,
  ScrollText,
  Undo2,
} from "lucide-react";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { ShortcutHints } from "../ShortcutHints";
import CloudSyncPanel from "./CloudSyncPanel";
import { Dropdown, HeaderButton, IconButton } from "./HeaderComponents";

interface HeaderProps {
  libraryCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTemplate: () => void;
  onOpenComplexTemplate: () => void;
  onOpenReverseConverter: () => void;
  onNewWorkspace: () => void;
  onOpenLibrary: () => void;
  lastSaved: Date | null;
  isSaving: boolean;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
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
  libraryCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenTemplate,
  onOpenComplexTemplate,
  onOpenReverseConverter,
  onNewWorkspace,
  onOpenLibrary,
  lastSaved,
  isSaving,
  autoSaveEnabled,
  onToggleAutoSave,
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

  const templateActions = (
    <>
      <div role="none" className="divide-y divide-gray-200 dark:divide-white/15">
        <MenuAction label="সাধারণ টেমপ্লেট" icon={<Layout size={16} />} onClick={onOpenTemplate} />
        <MenuAction label="জটিল টেমপ্লেট" icon={<FileText size={16} />} onClick={onOpenComplexTemplate} />
        <MenuAction label="রিভার্স কনভার্টার" icon={<Scale size={16} />} onClick={onOpenReverseConverter} />
      </div>
      <div role="separator" className="my-1 border-t border-gray-300 dark:border-white/20" />
      <MenuAction label="নতুন খতিয়ান" icon={<FilePlus2 size={16} />} onClick={onNewWorkspace} />
    </>
  );

  return (
    <header
      className={`print-hide sticky top-0 z-30 mb-10 border-b border-sky-200/60 px-3 text-slate-900 transition-all duration-200 dark:border-white/10 dark:text-slate-50 md:px-6 ${
        isCompact ? "bg-white/95 py-1.5 dark:bg-slate-950/90" : "bg-white/15 pt-5 py-2.5 dark:bg-slate-950/10"
      } ${
        isScrolled
          ? "shadow-xl shadow-slate-900/10 dark:shadow-black/40"
          : "shadow-md shadow-slate-900/5 dark:shadow-black/20"
      }`}
    >
      <div className="relative flex min-h-10 items-center gap-2">
        <div
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-slate-300/80 bg-white/85 px-3 py-1.5 text-slate-900 shadow-md shadow-slate-900/10 backdrop-blur-md transition-all duration-200 md:flex-none dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-50 dark:shadow-black/20"
          aria-label="খতিয়ান হিসাব"
        >
          <span
            className={`flex shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-teal-600 text-white shadow-md shadow-teal-950/30 transition-all duration-200 ${
              isCompact ? "h-8 w-8" : "h-11 w-11"
            }`}
          >
            <ScrollText size={isCompact ? 17 : 22} />
          </span>
          <span className="min-w-0">
            <span
              className={`block truncate font-bold leading-tight transition-all duration-200 ${
                isCompact ? "text-sm" : "text-base sm:text-lg"
              }`}
            >
              খতিয়ান হিসাব
            </span>
            <span
              aria-hidden={isCompact}
              className={`block overflow-hidden whitespace-normal text-xs leading-tight text-gray-600 transition-all duration-200 dark:text-gray-400 md:whitespace-nowrap ${
                isCompact ? "mt-0 max-h-0 opacity-0" : "mt-0.5 max-h-8 opacity-100"
              }`}
            >
              জমির মালিকানা ও বণ্টন হিসাব
            </span>
          </span>
        </div>

        <span aria-hidden="true" className="hidden h-6 w-px bg-gray-200 dark:bg-white/10 md:block" />

        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden items-center gap-1 rounded-xl border border-slate-300/80 bg-white/80 px-2 py-1.5 text-slate-900 shadow-md shadow-slate-900/10 backdrop-blur-md transition-all duration-200 md:flex dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-50 dark:shadow-black/20"
        >
          <Dropdown
            ariaLabel="টেমপ্লেট মেনু"
            triggerTitle="টেমপ্লেট"
            trigger={
              <>
                <Layout size={17} />
                <span className="hidden lg:inline">টেমপ্লেট</span>
                <ChevronDown
                  size={14}
                  className="hidden text-gray-500 dark:text-gray-400 lg:inline"
                  aria-hidden="true"
                />
              </>
            }
            triggerClassName="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white/60 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:border-white/10 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white/10"
            menuClassName="left-0 top-full mt-2 w-60"
          >
            {templateActions}
          </Dropdown>
          <HeaderButton
            icon={<LibraryBig size={17} />}
            onClick={onOpenLibrary}
            title="সংরক্ষিত খতিয়ান লাইব্রেরি"
            ariaLabel="লাইব্রেরি খুলুন"
            className="border border-gray-300 bg-white/60 hover:bg-gray-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            badge={
              libraryCount > 0 ? (
                <span className="rounded-full bg-teal-500/10 px-2 py-0.5 text-[11px] font-semibold leading-relaxed text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
                  {toBengaliNumber(String(libraryCount))}
                </span>
              ) : null
            }
          >
            লাইব্রেরি
          </HeaderButton>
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
                {templateActions}
                <div role="separator" className="my-1 border-t border-gray-200 dark:border-white/10" />
                <MenuAction
                  label="লাইব্রেরি"
                  icon={<LibraryBig size={16} />}
                  onClick={onOpenLibrary}
                  badge={
                    libraryCount > 0 ? (
                      <span className="rounded-full bg-teal-500/10 px-2 py-0.5 text-[11px] font-semibold leading-relaxed text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
                        {toBengaliNumber(String(libraryCount))}
                      </span>
                    ) : null
                  }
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
          />
        </div>
      </div>
    </header>
  );
}
