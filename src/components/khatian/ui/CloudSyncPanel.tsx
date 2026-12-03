"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  Cloud,
  CloudOff,
  LoaderCircle,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { showToast } from "@/lib/utils/toast";
import {
  switchLocalSyncAccount,
  syncFirestoreAccount,
} from "@/lib/utils/cloudSyncData";
import { SYNC_DATA_UPDATED_EVENT } from "@/lib/utils/syncMetadata";

type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";
type AuthMode = "signIn" | "signUp";

const AUTO_SYNC_STORAGE = "khatiyan_cloud_sync_auto_v1";
const lastSyncStorageKey = (uid: string) => `khatiyan_cloud_last_sync_${uid}`;

const formatTime = (value: string | null): string => {
  if (!value) return "এখনো সিঙ্ক হয়নি";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "এখনো সিঙ্ক হয়নি";
  return date.toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
};

const getAuthErrorMessage = (error: unknown): string => {
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : "";
  const messages: Record<string, string> = {
    "auth/invalid-credential": "ইমেইল বা পাসওয়ার্ড সঠিক নয়",
    "auth/wrong-password": "ইমেইল বা পাসওয়ার্ড সঠিক নয়",
    "auth/user-not-found": "এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি",
    "auth/email-already-in-use": "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে",
    "auth/weak-password": "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে",
    "auth/invalid-email": "সঠিক ইমেইল ঠিকানা লিখুন",
    "auth/popup-closed-by-user": "Google সাইন-ইন সম্পন্ন হয়নি",
    "auth/popup-blocked": "ব্রাউজার পপ-আপ আটকে দিয়েছে; আবার চেষ্টা করুন",
    "auth/network-request-failed": "নেটওয়ার্ক সংযোগ পরীক্ষা করে আবার চেষ্টা করুন",
    "auth/too-many-requests": "অনেকবার চেষ্টা হয়েছে; কিছুক্ষণ পর আবার চেষ্টা করুন",
    "auth/account-exists-with-different-credential": "এই ইমেইলে অন্য সাইন-ইন পদ্ধতির অ্যাকাউন্ট আছে",
    "permission-denied": "Firestore Security Rules এই ডেটার প্রবেশাধিকার দেয়নি",
    unavailable: "Firestore বর্তমানে পাওয়া যাচ্ছে না; ইন্টারনেট সংযোগ পরীক্ষা করুন",
    "resource-exhausted": "Firestore ব্যবহারের সীমা অতিক্রম হয়েছে",
    "failed-precondition": "Firestore ডেটাবেস সেটআপ পরীক্ষা করুন",
    "invalid-argument": "Firestore-এ পাঠানো ডেটা সঠিক নয়",
  };
  return messages[code] ?? (error instanceof Error ? error.message : "অথেনটিকেশন সম্পন্ন হয়নি");
};

export default function CloudSyncPanel() {
  const {
    status: authStatus,
    user,
    signInWithGoogle,
    signInWithEmail,
    createAccount,
    sendPasswordReset,
    signOut,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("signIn");
  const [authBusy, setAuthBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [autoSync, setAutoSync] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const activeUid = useRef("");
  const inFlight = useRef(false);
  const queued = useRef(false);
  const lastErrorToast = useRef(0);

  const syncNow = useCallback(async (uid: string, notify = true) => {
    if (!uid || uid !== activeUid.current) return;
    if (inFlight.current) {
      queued.current = true;
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus("offline");
      if (notify) showToast("ইন্টারনেট সংযোগ নেই। অনলাইনে এলে আবার সিঙ্ক করুন।", "error");
      return;
    }

    inFlight.current = true;
    setIsSyncing(true);
    setSyncStatus("syncing");
    try {
      await syncFirestoreAccount(uid, () => uid === activeUid.current);
      if (uid !== activeUid.current) return;
      const syncedAt = new Date().toISOString();
      localStorage.setItem(lastSyncStorageKey(uid), syncedAt);
      setLastSync(syncedAt);
      setSyncStatus("synced");
      if (notify) showToast("ক্লাউড সিঙ্ক সম্পন্ন হয়েছে", "success");
    } catch (error) {
      if (uid !== activeUid.current) return;
      setSyncStatus(navigator.onLine ? "error" : "offline");
      const message = getAuthErrorMessage(error);
      if (notify || Date.now() - lastErrorToast.current > 300000) {
        lastErrorToast.current = Date.now();
        showToast(message, "error");
      }
    } finally {
      inFlight.current = false;
      setIsSyncing(false);
      if (queued.current) {
        queued.current = false;
        const nextUid = activeUid.current;
        if (nextUid) window.setTimeout(() => void syncNow(nextUid, false), 300);
      }
    }
  }, []);

  const beginSync = useCallback(
    (uid: string, notify = false) => {
      try {
        switchLocalSyncAccount(uid);
        activeUid.current = uid;
        void syncNow(uid, notify);
      } catch (error) {
        console.error("Unable to prepare local account data for sync:", error);
        setSyncStatus("error");
        showToast("এই অ্যাকাউন্টের স্থানীয় ডেটা প্রস্তুত করা যায়নি", "error");
      }
    },
    [syncNow],
  );

  useEffect(() => {
    if (authStatus === "signedOut") {
      queued.current = false;
      activeUid.current = "";
      setSyncStatus("idle");
      setLastSync(null);
      return;
    }
    if (authStatus !== "signedIn" || !user) return;

    const uid = user.uid;
    let timer: number | undefined;
    try {
      switchLocalSyncAccount(uid);
      activeUid.current = uid;
      setLastSync(localStorage.getItem(lastSyncStorageKey(uid)));
      setAutoSync(localStorage.getItem(AUTO_SYNC_STORAGE) !== "false");
      setSyncStatus("idle");
      timer = window.setTimeout(() => beginSync(uid), 300);
    } catch (error) {
      console.error("Unable to switch local cloud sync account:", error);
      setSyncStatus("error");
      showToast("এই অ্যাকাউন্টের স্থানীয় ডেটা প্রস্তুত করা যায়নি", "error");
    }
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [authStatus, user?.uid, beginSync]);

  useEffect(() => {
    if (authStatus !== "signedIn" || !user || !autoSync) return;
    let timer: number | undefined;
    const scheduleSync = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => beginSync(user.uid), 1600);
    };
    const handleOnline = () => {
      setSyncStatus("idle");
      beginSync(user.uid);
    };
    const handleOffline = () => setSyncStatus("offline");
    const interval = window.setInterval(() => beginSync(user.uid), 60000);

    window.addEventListener(SYNC_DATA_UPDATED_EVENT, scheduleSync);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener(SYNC_DATA_UPDATED_EVENT, scheduleSync);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [authStatus, user?.uid, autoSync, beginSync]);

  const submitEmailAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthBusy(true);
    try {
      if (authMode === "signUp") {
        await createAccount(email, password);
        showToast("অ্যাকাউন্ট তৈরি হয়েছে", "success");
      } else {
        await signInWithEmail(email, password);
        showToast("লগইন সফল হয়েছে", "success");
      }
      setPassword("");
    } catch (error) {
      showToast(getAuthErrorMessage(error), "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast("Google লগইন সফল হয়েছে", "success");
    } catch (error) {
      showToast(getAuthErrorMessage(error), "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      showToast("পাসওয়ার্ড রিসেটের জন্য ইমেইল লিখুন", "info");
      return;
    }
    setAuthBusy(true);
    try {
      await sendPasswordReset(email);
      showToast("পাসওয়ার্ড রিসেটের নির্দেশনা ইমেইলে পাঠানো হয়েছে", "success");
    } catch (error) {
      showToast(getAuthErrorMessage(error), "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut();
      showToast("সাইন-আউট হয়েছে; স্থানীয় ডেটা অক্ষত আছে", "success");
    } catch (error) {
      showToast(getAuthErrorMessage(error), "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const toggleAutoSync = (enabled: boolean) => {
    localStorage.setItem(AUTO_SYNC_STORAGE, String(enabled));
    setAutoSync(enabled);
    if (enabled && user) beginSync(user.uid);
  };

  const syncLabel: Record<SyncStatus, string> = {
    idle: "সিঙ্কের অপেক্ষায়",
    syncing: "সিঙ্ক হচ্ছে",
    synced: "সিঙ্ক সম্পন্ন",
    offline: "অফলাইন",
    error: "সিঙ্কে সমস্যা",
  };

  return (
    <section className="mb-3 rounded-lg border border-sky-200 bg-sky-50/80 p-3 dark:border-sky-900 dark:bg-sky-950/30">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            {syncStatus === "offline" ? <CloudOff size={18} /> : <Cloud size={18} />}
            <span>ক্লাউড ব্যাকআপ ও সিঙ্ক</span>
            {authStatus === "signedIn" && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  syncStatus === "synced"
                    ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200"
                    : syncStatus === "error" || syncStatus === "offline"
                      ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                      : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                }`}
                aria-live="polite"
              >
                {syncStatus === "syncing" && <LoaderCircle className="mr-1 inline animate-spin" size={12} />}
                {syncLabel[syncStatus]}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {authStatus === "signedIn"
              ? `শেষ সিঙ্ক: ${formatTime(lastSync)} · খতিয়ান ও দুই ধরনের টেমপ্লেট`
              : "লগইন না করলে ডেটা শুধু এই ব্রাউজারেই থাকবে"}
          </p>
        </div>

        {authStatus === "signedIn" && user ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 flex items-center gap-1 text-xs text-slate-700 dark:text-slate-200">
              <UserRound size={15} /> {user.displayName || user.email || "লগইন করা ব্যবহারকারী"}
            </span>
            <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200">
              <input type="checkbox" checked={autoSync} onChange={(event) => toggleAutoSync(event.target.checked)} />
              অটো-সিঙ্ক
            </label>
            <button
              type="button"
              onClick={() => beginSync(user.uid, true)}
              disabled={isSyncing}
              className="flex items-center gap-1.5 rounded bg-sky-700 px-3 py-2 text-sm text-white hover:bg-sky-800 disabled:opacity-50"
            >
              <RefreshCw size={15} className={isSyncing ? "animate-spin" : ""} /> এখনই সিঙ্ক করুন
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={authBusy}
              className="flex items-center gap-1 rounded border border-slate-300 px-2.5 py-2 text-xs text-slate-700 hover:bg-white disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut size={14} /> সাইন-আউট
            </button>
          </div>
        ) : authStatus === "loading" ? (
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <LoaderCircle size={16} className="animate-spin" /> অথেনটিকেশন যাচাই হচ্ছে
          </div>
        ) : authStatus === "unavailable" ? (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            Firebase কনফিগার করা নেই। `.env.local`-এ Firebase web app configuration যোগ করুন।
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={authBusy}
              className="flex items-center justify-center gap-2 rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <LogIn size={15} /> Google দিয়ে চালিয়ে যান
            </button>
            <form onSubmit={submitEmailAuth} className="flex flex-wrap items-center gap-2">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ইমেইল"
                aria-label="ইমেইল"
                autoComplete="email"
                required
                className="min-w-36 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
              />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="পাসওয়ার্ড"
                aria-label="পাসওয়ার্ড"
                autoComplete={authMode === "signUp" ? "new-password" : "current-password"}
                minLength={6}
                required
                className="min-w-32 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="flex items-center gap-1 rounded bg-indigo-700 px-3 py-2 text-sm text-white hover:bg-indigo-800 disabled:opacity-50"
              >
                {authBusy ? <LoaderCircle size={14} className="animate-spin" /> : <Mail size={14} />}
                {authMode === "signUp" ? "সাইন-আপ" : "লগইন"}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode((mode) => (mode === "signIn" ? "signUp" : "signIn"))}
                className="text-xs text-indigo-700 underline dark:text-indigo-300"
              >
                {authMode === "signUp" ? "আগে অ্যাকাউন্ট আছে? লগইন" : "নতুন অ্যাকাউন্ট"}
              </button>
              {authMode === "signIn" && (
                <button
                  type="button"
                  onClick={() => void handlePasswordReset()}
                  disabled={authBusy}
                  className="text-xs text-slate-600 underline disabled:opacity-50 dark:text-slate-300"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </button>
              )}
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
