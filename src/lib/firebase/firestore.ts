import { getFirestore } from "@firebase/firestore";
import { getFirebaseClientApp } from "@/lib/firebase/client";

export const getFirebaseClientFirestore = () => {
  const app = getFirebaseClientApp();
  return app ? getFirestore(app) : null;
};
