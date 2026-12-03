"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@firebase/auth";
import { showToast } from "@/lib/utils/toast";

type AuthStatus = "loading" | "unavailable" | "signedOut" | "signedIn";

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const getFirebaseModules = async () => {
  const [client, authSdk] = await Promise.all([import("@/lib/firebase/client"), import("@firebase/auth")]);
  const auth = client.getFirebaseClientAuth();
  if (!auth) throw new Error("Firebase authentication is not configured");
  return { auth, authSdk };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let disposed = false;
    let unsubscribe = () => {};
    try {
      localStorage.removeItem("khatiyan_cloud_sync_key_v1");
      localStorage.removeItem("khatiyan_cloud_sync_last_at_v1");
    } catch (error) {
      console.error("Unable to remove obsolete local sync credentials:", error);
    }

    void Promise.all([import("@/lib/firebase/client"), import("@firebase/auth")])
      .then(([client, authSdk]) => {
        if (disposed) return;
        const auth = client.getFirebaseClientAuth();
        if (!auth) {
          setStatus("unavailable");
          return;
        }
        unsubscribe = authSdk.onAuthStateChanged(
          auth,
          (nextUser) => {
            setUser(nextUser);
            setStatus(nextUser ? "signedIn" : "signedOut");
          },
          (error) => {
            console.error("Firebase auth state listener failed:", error);
            setUser(null);
            setStatus("unavailable");
            showToast("অথেনটিকেশন অবস্থা যাচাই করা যায়নি", "error");
          },
        );
      })
      .catch((error: unknown) => {
        console.error("Firebase authentication could not initialize:", error);
        if (!disposed) {
          setStatus("unavailable");
          showToast("Firebase অথেনটিকেশন চালু করা যায়নি", "error");
        }
      });

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const { auth, authSdk } = await getFirebaseModules();
    await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const { auth, authSdk } = await getFirebaseModules();
    await authSdk.signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const createAccount = useCallback(async (email: string, password: string) => {
    const { auth, authSdk } = await getFirebaseModules();
    await authSdk.createUserWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { auth, authSdk } = await getFirebaseModules();
    await authSdk.sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    const { auth, authSdk } = await getFirebaseModules();
    await authSdk.signOut(auth);
  }, []);

  const value = useMemo(
    () => ({
      status,
      user,
      signInWithGoogle,
      signInWithEmail,
      createAccount,
      sendPasswordReset,
      signOut,
    }),
    [status, user, signInWithGoogle, signInWithEmail, createAccount, sendPasswordReset, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
