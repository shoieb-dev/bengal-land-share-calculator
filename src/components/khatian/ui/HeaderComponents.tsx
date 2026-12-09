"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Cloud,
  CloudCheck,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { formatTimeAgo } from "@/lib/utils/storage";

interface HeaderButtonProps {
  children: ReactNode;
  icon?: ReactNode;
  onClick: () => void;
  title?: string;
  ariaLabel?: string;
  badge?: ReactNode;
  menuItem?: boolean;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
}

export function HeaderButton({
  children,
  icon,
  onClick,
  title,
  ariaLabel,
  badge,
  menuItem = false,
  disabled = false,
  className = "",
  labelClassName = "hidden lg:inline",
}: HeaderButtonProps) {
  return (
    <button
      type="button"
      role={menuItem ? "menuitem" : undefined}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium leading-relaxed text-gray-700 transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-white/10 ${className}`}
    >
      {icon}
      <span className={labelClassName}>{children}</span>
      {badge}
    </button>
  );
}

interface IconButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  menuItem?: boolean;
}

export function IconButton({
  icon,
  label,
  onClick,
  disabled = false,
  className = "",
  menuItem = false,
}: IconButtonProps) {
  return (
    <button
      type="button"
      role={menuItem ? "menuitem" : undefined}
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white ${className}`}
    >
      {icon}
    </button>
  );
}

interface DropdownProps {
  trigger: ReactNode;
  ariaLabel: string;
  triggerTitle?: string;
  children: ReactNode;
  className?: string;
  menuClassName?: string;
  triggerClassName?: string;
}

export function Dropdown({
  trigger,
  ariaLabel,
  triggerTitle,
  children,
  className = "relative",
  menuClassName = "right-0 top-full mt-2 w-60",
  triggerClassName = "",
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const focusMenuItem = (position: "first" | "last") => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)');
    if (!items?.length) return;
    items[position === "first" ? 0 : items.length - 1].focus();
  };

  return (
    <div ref={rootRef} className={className}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        title={triggerTitle}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            window.requestAnimationFrame(() => focusMenuItem(event.key === "ArrowUp" ? "last" : "first"));
          }
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={ariaLabel}
          onKeyDown={(event) => {
            const items = Array.from(
              menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [],
            );
            if (!items.length) return;
            const currentIndex = items.indexOf(document.activeElement as HTMLElement);
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              items[(currentIndex + step + items.length) % items.length].focus();
            } else if (event.key === "Home") {
              event.preventDefault();
              items[0].focus();
            } else if (event.key === "End") {
              event.preventDefault();
              items[items.length - 1].focus();
            }
          }}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('[role="menuitem"]')) setOpen(false);
          }}
          className={`header-dropdown-enter absolute z-10 rounded-xl border border-gray-200 bg-white p-1.5 text-gray-900 shadow-2xl shadow-slate-900/15 dark:border-white/10 dark:bg-gray-900 dark:text-white dark:shadow-black/40 ${menuClassName}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-900 ${
        checked ? "bg-teal-600" : "bg-gray-300 dark:bg-gray-600"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export type HeaderSyncStatus = "idle" | "syncing" | "synced" | "offline" | "error" | "local";

interface SaveStatusPillProps {
  isSaving: boolean;
  lastSaved: Date | null;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  syncStatus: HeaderSyncStatus;
  isSignedIn: boolean;
  lastSync: string | null;
}

const formatExactTime = (date: Date | null) =>
  date && !Number.isNaN(date.getTime())
    ? date.toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })
    : "এখনো সংরক্ষণ হয়নি";

export function SaveStatusPill({
  isSaving,
  lastSaved,
  autoSaveEnabled,
  onToggleAutoSave,
  syncStatus,
  isSignedIn,
  lastSync,
}: SaveStatusPillProps) {
  const [open, setOpen] = useState(false);
  const [timeAgo, setTimeAgo] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!lastSaved) {
      setTimeAgo("");
      return;
    }
    const updateTime = () => setTimeAgo(formatTimeAgo(lastSaved));
    updateTime();
    const interval = window.setInterval(updateTime, 30000);
    return () => window.clearInterval(interval);
  }, [lastSaved]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const tone =
    syncStatus === "error"
      ? "text-red-600 dark:text-red-300"
      : isSaving || syncStatus === "syncing"
        ? "text-sky-700 dark:text-sky-300"
        : syncStatus === "synced" || (lastSaved && autoSaveEnabled)
          ? "text-emerald-700 dark:text-emerald-300"
          : "text-gray-600 dark:text-gray-300";
  const statusText = isSaving
    ? "সংরক্ষণ হচ্ছে…"
    : syncStatus === "syncing"
      ? "সিঙ্ক হচ্ছে…"
      : syncStatus === "synced"
        ? "সিঙ্ক সম্পন্ন"
        : syncStatus === "error"
          ? "সিঙ্কে সমস্যা"
          : syncStatus === "offline" || syncStatus === "local" || !isSignedIn
            ? "লোকাল"
            : lastSaved && autoSaveEnabled
              ? `সংরক্ষিত · ${timeAgo || "এইমাত্র"}`
              : "সিঙ্কের অপেক্ষায়";

  return (
    <div ref={rootRef} className="relative block backdrop-blur-md">
      <button
        type="button"
        aria-label={`সেভ ও সিঙ্কের অবস্থা: ${statusText}`}
        title={`সেভ ও সিঙ্কের অবস্থা: ${statusText}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-live="polite"
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-10 items-center gap-1.5 rounded-full border border-gray-300 bg-white/70 px-3 text-xs font-medium leading-relaxed transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 ${tone}`}
      >
        {isSaving || syncStatus === "syncing" ? (
          <Loader2 size={15} className="animate-spin" />
        ) : syncStatus === "synced" ? (
          <CloudCheck size={15} />
        ) : syncStatus === "offline" || syncStatus === "local" || !isSignedIn ? (
          <CloudOff size={15} />
        ) : syncStatus === "error" ? (
          <AlertCircle size={15} />
        ) : lastSaved && autoSaveEnabled ? (
          <Check size={15} />
        ) : (
          <Cloud size={15} />
        )}
        <span className="hidden lg:inline">{statusText}</span>
      </button>
      {open && (
        <section
          role="dialog"
          aria-label="সেভ ও সিঙ্ক সেটিংস"
          className="header-dropdown-enter absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-2xl shadow-slate-900/15 dark:border-white/10 dark:bg-gray-900 dark:text-white dark:shadow-black/40"
        >
          <div className="flex min-h-11 items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium leading-relaxed">অটো-সেভ</p>
              <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                এই ডিভাইসে স্বয়ংক্রিয়ভাবে সংরক্ষণ
              </p>
            </div>
            <Switch checked={autoSaveEnabled} onChange={onToggleAutoSave} label="অটো-সেভ চালু" />
          </div>
          <div className="mt-3 border-t border-gray-200 pt-3 text-xs leading-relaxed text-gray-700 dark:border-white/10 dark:text-gray-300">
            <p>শেষ সেভ: {formatExactTime(lastSaved)}</p>
            {isSignedIn && (
              <p className="mt-1">শেষ সিঙ্ক: {lastSync ? formatExactTime(new Date(lastSync)) : "এখনো সিঙ্ক হয়নি"}</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

interface UserMenuProps {
  isSignedIn: boolean;
  isLoading: boolean;
  isAuthBusy: boolean;
  isSyncing: boolean;
  loginDisabled: boolean;
  userName: string | null;
  userEmail: string | null;
  autoSync: boolean;
  onLogin: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
}

export function UserMenu({
  isSignedIn,
  isLoading,
  isAuthBusy,
  isSyncing,
  loginDisabled,
  userName,
  userEmail,
  autoSync,
  onLogin,
  onSignOut,
  onSyncNow,
  onToggleAutoSync,
}: UserMenuProps) {
  if (isLoading) {
    return (
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white"
        aria-label="অথেনটিকেশন যাচাই হচ্ছে"
      >
        <Loader2 size={17} className="animate-spin" />
      </span>
    );
  }

  if (!isSignedIn) {
    return (
      <button
        type="button"
        onClick={onLogin}
        disabled={loginDisabled}
        title={loginDisabled ? "Firebase কনফিগার করা নেই" : "লগইন"}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white shadow-lg shadow-teal-950/20 transition hover:bg-teal-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <LogIn size={17} />
        <span className="hidden lg:inline">লগইন</span>
      </button>
    );
  }

  const initial = (userName || userEmail || "U").trim().charAt(0).toLocaleUpperCase("bn-BD");
  return (
    <Dropdown
      ariaLabel="প্রোফাইল মেনু"
      triggerTitle="প্রোফাইল মেনু"
      triggerClassName="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-700 px-2.5 text-sm font-semibold text-white shadow-lg shadow-teal-950/20 transition hover:bg-teal-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
      trigger={
        <>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-sm font-bold"
            aria-hidden="true"
          >
            {initial || <UserRound size={15} />}
          </span>
          <span className="hidden max-w-32 truncate lg:inline">{userName || userEmail || "প্রোফাইল"}</span>
          <ChevronDown size={14} className="hidden lg:inline" aria-hidden="true" />
        </>
      }
      menuClassName="right-0 top-full mt-2 w-72 max-w-[calc(100vw-1.5rem)]"
    >
      <div role="none" className="border-b border-gray-200 px-3 py-2.5 dark:border-white/10">
        <p className="truncate text-sm font-semibold leading-relaxed">{userName || "লগইন করা ব্যবহারকারী"}</p>
        {userEmail && <p className="truncate text-xs leading-relaxed text-gray-600 dark:text-gray-400">{userEmail}</p>}
      </div>
      <button
        type="button"
        role="menuitem"
        onClick={onSyncNow}
        disabled={isSyncing}
        className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-white/10"
      >
        <RefreshCw size={16} className={isSyncing ? "animate-spin" : ""} /> এখনই সিঙ্ক করুন
      </button>
      <div
        role="none"
        className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-1 text-sm text-gray-700 dark:text-gray-200"
      >
        <span>অটো-সিঙ্ক</span>
        <Switch checked={autoSync} onChange={onToggleAutoSync} label="অটো-সিঙ্ক চালু" />
      </div>
      <div className="my-1 border-t border-gray-200 dark:border-white/10" />
      <button
        type="button"
        role="menuitem"
        onClick={onSignOut}
        disabled={isAuthBusy}
        className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 transition hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-300"
      >
        <LogOut size={16} /> সাইন আউট
      </button>
    </Dropdown>
  );
}
