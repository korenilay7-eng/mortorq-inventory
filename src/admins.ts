import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from "firebase/auth";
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

export async function signIn(): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider());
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
