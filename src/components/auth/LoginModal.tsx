"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  ArrowLeft,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";

type LoginMode = "login" | "register" | "reset";

export interface LoginModalProps {
  show: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string) => Promise<void>;
  onGoogle: () => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  isLoading: boolean;
  error?: string | null;
}

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  autoComplete: string;
  error?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export function GoogleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-2 4.7-4.2 6.1l6.7 5.2c3.9-3.6 6.1-8.8 6.1-15z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4.1 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.1l-7 5.4C9.2 39.6 16.1 44 24 44z"
      />
      <path
        fill="#FBBC05"
        d="M12.8 27.7c-.4-1.2-.7-2.4-.7-3.7s.2-2.5.7-3.7l-7-5.4C4.6 17.8 4 20.8 4 24s.6 6.2 1.8 9.1l7-5.4z"
      />
      <path
        fill="#EA4335"
        d="M24 12.2c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4 16.1 4 9.2 8.4 5.8 14.9l7 5.4c1.6-4.6 6-8.1 11.2-8.1z"
      />
    </svg>
  );
}

export function PasswordInput({
  id,
  label,
  value,
  autoComplete,
  error,
  onChange,
  onBlur,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium leading-relaxed text-gray-700 dark:text-gray-200">
        {label}
      </label>
      <div className="relative">
        <Lock
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
        />
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-12 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-xs leading-relaxed text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export default function LoginModal({
  show,
  onClose,
  onLogin,
  onRegister,
  onGoogle,
  onResetPassword,
  isLoading,
  error,
}: LoginModalProps) {
  const [mode, setMode] = useState<LoginMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [serverErrorDismissed, setServerErrorDismissed] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!show) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => emailInputRef.current?.focus(), 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [show, onClose]);

  useEffect(() => {
    setServerErrorDismissed(false);
  }, [error]);

  if (!show || typeof document === "undefined") return null;

  const clearValidation = () => {
    setEmailError("");
    setPasswordError("");
    setConfirmPasswordError("");
  };

  const changeMode = (nextMode: LoginMode) => {
    clearValidation();
    setServerErrorDismissed(true);
    setMode(nextMode);
  };

  const validate = () => {
    const nextEmailError = isValidEmail(email) ? "" : "সঠিক ইমেইল ঠিকানা লিখুন।";
    const nextPasswordError =
      mode !== "reset" && password.length < 6 ? "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।" : "";
    const nextConfirmError =
      mode === "register" && confirmPassword !== password ? "দুটি পাসওয়ার্ড মিলছে না।" : "";

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmPasswordError(nextConfirmError);
    return !nextEmailError && !nextPasswordError && !nextConfirmError;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    setServerErrorDismissed(false);
    if (mode === "login") await onLogin(email.trim(), password);
    else if (mode === "register") await onRegister(email.trim(), password);
    else await onResetPassword(email.trim());
  };

  const title =
    mode === "login" ? "ক্লাউড অ্যাকাউন্ট / লগইন" : mode === "register" ? "নতুন অ্যাকাউন্ট তৈরি" : "পাসওয়ার্ড রিসেট";
  const subtitle =
    mode === "login"
      ? "আপনার কাজ প্রথমে এই ডিভাইসে সংরক্ষিত হয়।"
      : mode === "register"
        ? "আপনার ইমেইল দিয়ে একটি নিরাপদ অ্যাকাউন্ট তৈরি করুন।"
        : "রিসেট নির্দেশনা পেতে আপনার ইমেইল লিখুন।";

  return createPortal(
    <div
      className="auth-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        tabIndex={-1}
        className="auth-modal-panel relative my-auto max-h-[90vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-white text-gray-900 shadow-2xl shadow-black/40 dark:bg-gray-900 dark:text-white"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-200 bg-white/95 px-5 pb-4 pt-5 backdrop-blur dark:border-white/10 dark:bg-gray-900/95 sm:px-6 sm:pt-6">
          <div className="flex items-center gap-3">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
              <span className="absolute inset-0 rounded-full bg-indigo-400/20 blur-md" aria-hidden="true" />
              <Cloud size={22} className="relative" aria-hidden="true" />
            </span>
            <div>
              <h2 id="auth-modal-title" className="text-base font-bold leading-relaxed sm:text-lg">
                {title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300 sm:text-sm">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 hover:text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </header>

        <div key={mode} className="auth-modal-content-enter space-y-4 p-5 sm:p-6">
          {error && !serverErrorDismissed && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm leading-relaxed text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode !== "reset" && (
            <>
              <button
                type="button"
                onClick={() => {
                  setServerErrorDismissed(true);
                  void onGoogle();
                }}
                disabled={isLoading}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 shadow-sm transition hover:bg-gray-50 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              >
                {isLoading ? <Loader2 size={19} className="animate-spin text-indigo-600" /> : <GoogleIcon />}
                Google দিয়ে চালিয়ে যান
              </button>

              <div className="flex items-center gap-3 text-xs font-medium text-gray-600 dark:text-gray-300">
                <span className="h-px flex-1 bg-linear-to-r from-transparent via-gray-300 to-gray-300 dark:via-gray-600 dark:to-gray-600" />
                অথবা ইমেইল দিয়ে
                <span className="h-px flex-1 bg-linear-to-l from-transparent via-gray-300 to-gray-300 dark:via-gray-600 dark:to-gray-600" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium leading-relaxed text-gray-700 dark:text-gray-200">
                ইমেইল
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
                />
                <input
                  ref={emailInputRef}
                  id="auth-email"
                  type="email"
                  value={email}
                  autoFocus
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError("");
                    setServerErrorDismissed(true);
                  }}
                  onBlur={() => {
                    if (email && !isValidEmail(email)) setEmailError("সঠিক ইমেইল ঠিকানা লিখুন।");
                  }}
                  autoComplete="email"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? "auth-email-error" : undefined}
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                />
              </div>
              {emailError && (
                <p id="auth-email-error" className="mt-1 text-xs leading-relaxed text-red-700 dark:text-red-300">
                  {emailError}
                </p>
              )}
            </div>

            {mode !== "reset" && (
              <>
                <PasswordInput
                  id="auth-password"
                  label="পাসওয়ার্ড"
                  value={password}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  error={passwordError}
                  onChange={(value) => {
                    setPassword(value);
                    setPasswordError("");
                    setServerErrorDismissed(true);
                  }}
                  onBlur={() => {
                    if (password.length < 6) setPasswordError("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।");
                  }}
                />
                {mode === "register" && (
                  <PasswordInput
                    id="auth-confirm-password"
                    label="পাসওয়ার্ড নিশ্চিত করুন"
                    value={confirmPassword}
                    autoComplete="new-password"
                    error={confirmPasswordError}
                    onChange={(value) => {
                      setConfirmPassword(value);
                      setConfirmPasswordError("");
                      setServerErrorDismissed(true);
                    }}
                    onBlur={() => {
                      if (confirmPassword !== password) setConfirmPasswordError("দুটি পাসওয়ার্ড মিলছে না।");
                    }}
                  />
                )}
              </>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-900/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
            >
              {isLoading && <Loader2 size={18} className="animate-spin" />}
              {mode === "login" ? "লগইন" : mode === "register" ? "অ্যাকাউন্ট তৈরি করুন" : "রিসেট নির্দেশনা পাঠান"}
            </button>
          </form>

          {mode === "login" ? (
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
              <button
                type="button"
                onClick={() => changeMode("register")}
                className="min-h-11 text-left text-gray-600 transition hover:text-indigo-600 hover:underline dark:text-gray-300 dark:hover:text-indigo-300"
              >
                নতুন অ্যাকাউন্ট তৈরি করুন
              </button>
              <button
                type="button"
                onClick={() => changeMode("reset")}
                className="min-h-11 text-right text-gray-600 transition hover:text-indigo-600 hover:underline dark:text-gray-300 dark:hover:text-indigo-300"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => changeMode("login")}
              className="flex min-h-11 w-full items-center justify-center gap-1.5 text-sm text-gray-600 transition hover:text-indigo-600 hover:underline dark:text-gray-300 dark:hover:text-indigo-300"
            >
              <ArrowLeft size={15} /> লগইনে ফিরে যান
            </button>
          )}

          <div className="flex items-center justify-center gap-2 border-t border-gray-200 pt-3 text-xs leading-relaxed text-gray-600 dark:border-gray-700 dark:text-gray-300">
            <ShieldCheck size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            আপনার তথ্য সুরক্ষিত থাকবে
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}
