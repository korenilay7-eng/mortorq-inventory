import {
  createUserWithEmailAndPassword, GoogleAuthProvider, onIdTokenChanged, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signInWithRedirect, signOut as firebaseSignOut,
} from "firebase/auth";
import type { FirebaseError } from "firebase/app";
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase.ts";

export type Visitor =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "unverified" | "not-admin" | "admin"; email: string };

/** Follows who is signed in, and whether their email is on the admin list. */
export function watchVisitor(onChange: (visitor: Visitor) => void) {
  return onIdTokenChanged(auth, async (user) => {
    const email = user?.email?.toLowerCase();
    if (!email) return onChange({ status: "signed-out" });
    // Anyone can type any email when making an account, so it counts for nothing until its owner
    // opens the link we send. Read it from the token, because that's what the database rules see.
    // user.emailVerified turns true a moment earlier, and the report would be refused.
    const token = await user!.getIdTokenResult().catch(() => null);
    const verified = token ? token.claims.email_verified : user!.emailVerified; // no token without wifi
    if (!verified) return onChange({ status: "unverified", email });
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

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function createAccount(email: string, password: string): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  // The account exists either way. If this fails, the next screen can send it again.
  await sendEmailVerification(user).catch(() => {});
}

export async function sendVerification(): Promise<void> {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}

/** Asks whether the link in the email has been opened yet. */
export async function refreshVisitor(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  await user.reload();
  // The database goes by this token, so get a new one that says the email is verified.
  if (user.emailVerified) await user.getIdToken(true);
  return user.emailVerified;
}

/** Acts the same when there's no such account, so nobody can use it to find out who has one. */
export async function sendPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    if ((error as FirebaseError).code !== "auth/user-not-found") throw error;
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
