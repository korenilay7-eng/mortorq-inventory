import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut as firebaseSignOut } from "firebase/auth";
import type { FirebaseError } from "firebase/app";
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase.ts";

export type Visitor =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "not-admin" | "admin"; email: string };

/** Follows who is signed in, and whether their email is on the admin list. */
export function watchVisitor(onChange: (visitor: Visitor) => void) {
  return onAuthStateChanged(auth, async (user) => {
    const email = user?.email?.toLowerCase();
    if (!email) return onChange({ status: "signed-out" });
    const entry = await getDoc(doc(db, "admins", email)).catch(() => null);
    onChange({ status: entry?.exists() ? "admin" : "not-admin", email });
  });
}

// Phones and tablets sometimes block the sign-in pop-up, and a home screen app can't open one.
// Then the whole page goes to Google and comes back signed in.
const NEEDS_REDIRECT = ["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"];

export async function signIn(): Promise<void> {
  const provider = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    if (!NEEDS_REDIRECT.includes((error as FirebaseError).code)) throw error;
    await signInWithRedirect(auth, provider);
  }
}

export function signOut(): Promise<void> {
  return firebaseSignOut(auth);
}

export function watchAdminEmails(onChange: (emails: string[]) => void, onError: () => void) {
  return onSnapshot(collection(db, "admins"), (snapshot) => onChange(snapshot.docs.map((d) => d.id)), onError);
}

export function addAdmin(email: string): Promise<void> {
  return setDoc(doc(db, "admins", email.trim().toLowerCase()), {});
}

export function removeAdmin(email: string): Promise<void> {
  return deleteDoc(doc(db, "admins", email));
}
