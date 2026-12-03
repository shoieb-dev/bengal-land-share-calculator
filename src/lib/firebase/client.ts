import { getApps, initializeApp } from "@firebase/app";
import { getAuth } from "@firebase/auth";
import type { FirebaseApp } from "@firebase/app";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const isFirebaseClientConfigured = (): boolean =>
  Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

export const getFirebaseClientApp = (): FirebaseApp | null => {
  if (!isFirebaseClientConfigured()) return null;
  return getApps().find((registeredApp) => registeredApp.name === "[DEFAULT]") ?? initializeApp(config);
};

export const getFirebaseClientAuth = () => {
  const app = getFirebaseClientApp();
  return app ? getAuth(app) : null;
};
