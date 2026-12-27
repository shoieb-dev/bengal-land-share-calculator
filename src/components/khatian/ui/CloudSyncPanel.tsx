"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import LoginModal from "@/components/auth/LoginModal";
import { SaveStatusPill, UserMenu } from "./HeaderComponents";
import { showToast } from "@/lib/utils/toast";
import { switchLocalSyncAccount, syncFirestoreAccount } from "@/lib/utils/cloudSyncData";
import { SYNC_DATA_UPDATED_EVENT } from "@/lib/utils/syncMetadata";

export type CloudSyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";

interface CloudSyncPanelProps {
  lastSaved: Date | null;
  isSaving: boolean;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onSyncStateChange?: (status: CloudSyncStatus, lastSync: string | null) => void;
}

const AUTO_SYNC_STORAGE = "khatiyan_cloud_sync_auto_v1";
const lastSyncStorageKey = (uid: string) => `khatiyan_cloud_last_sync_${uid}`;

const getAuthErrorMessage = (error: unknown): string => {
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "";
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

export default function CloudSyncPanel({
  lastSaved,
  isSaving,
  autoSaveEnabled,
  onToggleAutoSave,
  onSyncStateChange,
}: CloudSyncPanelProps) {
  const {
    status: authStatus,
    user,
    signInWithGoogle,
    signInWithEmail,
    createAccount,
    sendPasswordReset,
    signOut,
  } = useAuth();
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>("idle");
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [autoSync, setAutoSync] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const activeUid = useRef("");
  const inFlight = useRef(false);
  const queued = useRef(false);
  const lastErrorToast = useRef(0);

  useEffect(() => {
    onSyncStateChange?.(authStatus === "signedIn" ? syncStatus : "idle", lastSync);
  }, [authStatus, lastSync, onSyncStateChange, syncStatus]);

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

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthError(null);
  }, []);

  const handleEmailLogin = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
      showToast("লগইন সফল হয়েছে", "success");
      closeAuthModal();
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      showToast(message, "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await createAccount(email, password);
      showToast("অ্যাকাউন্ট তৈরি হয়েছে", "success");
      closeAuthModal();
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      showToast(message, "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      showToast("Google লগইন সফল হয়েছে", "success");
      closeAuthModal();
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      showToast(message, "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendPasswordReset(email);
      showToast("পাসওয়ার্ড রিসেটের নির্দেশনা ইমেইলে পাঠানো হয়েছে", "success");
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setAuthError(message);
      showToast(message, "error");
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

  return (
    <>
      <div className="flex items-center gap-2">
        <SaveStatusPill
          isSaving={isSaving}
          lastSaved={lastSaved}
          autoSaveEnabled={autoSaveEnabled}
          onToggleAutoSave={onToggleAutoSave}
          syncStatus={authStatus === "signedIn" ? syncStatus : "local"}
          isSignedIn={authStatus === "signedIn"}
          lastSync={lastSync}
        />
        <UserMenu
          isSignedIn={authStatus === "signedIn" && Boolean(user)}
          isLoading={authStatus === "loading"}
          isAuthBusy={authBusy}
          isSyncing={isSyncing}
          userName={user?.displayName ?? null}
          userEmail={user?.email ?? null}
          autoSync={autoSync}
          loginDisabled={authStatus === "unavailable"}
          onLogin={() => {
            setAuthError(null);
            setAuthModalOpen(true);
          }}
          onSignOut={() => void handleSignOut()}
          onSyncNow={() => user && beginSync(user.uid, true)}
          onToggleAutoSync={toggleAutoSync}
        />
      </div>

      <LoginModal
        show={authModalOpen}
        onClose={closeAuthModal}
        onLogin={handleEmailLogin}
        onRegister={handleRegister}
        onGoogle={handleGoogleSignIn}
        onResetPassword={handlePasswordReset}
        isLoading={authBusy}
        error={authError}
      />
    </>
  );
}
