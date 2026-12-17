import { useState, type FormEvent } from "react";
import { createAccount, sendPasswordReset, signIn, signInWithEmail } from "../admins.ts";

const WRONG = "Wrong email or password. If you don't have an account yet, press I'm new.";
const ERRORS: Record<string, string> = {
  // Firebase uses any of these three, depending on its settings.
  "auth/invalid-credential": WRONG,
  "auth/wrong-password": WRONG,
  "auth/user-not-found": WRONG,
  "auth/invalid-email": "Type a full email address.",
  "auth/email-already-in-use": "That email already has an account. Sign in, or press Forgot password.",
  "auth/weak-password": "Pick a longer password.",
  "auth/password-does-not-meet-requirements": "Pick a stronger password.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.",
  "auth/network-request-failed": "No connection. Check your wifi and try again.",
};

function errorText(error: unknown): string {
  const { code } = error as { code?: string };
  return ERRORS[code ?? ""] ?? "That didn't work. Try again.";
}

/** Google for anyone who can use it, and a password for school computers that block Google accounts. */
export function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function attempt(action: () => Promise<void>, done = "") {
    setMessage("");
    setError("");
    setBusy(true);
    try {
      await action();
      setMessage(done);
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(false);
    }
  }

  const hasEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!hasEmail) return setError("Type a full email address.");
    if (!password) return setError("Type a password.");
    if (isNew && password.length < 8) return setError("Use at least 8 characters.");
    attempt(() => (isNew ? createAccount(email, password) : signInWithEmail(email, password)));
  }

  function handleForgot() {
    if (!hasEmail) return setError("Type your email first, then press Forgot password.");
    attempt(() => sendPasswordReset(email), "If that email has an account, we sent it a link. Check spam too.");
  }

  return (
    <div className="sign-in">
      <h1>Admin reports</h1>
      <p>Sign in to see who hasn't returned what. You only need this if you're an admin.</p>
      <button className="primary" disabled={busy} onClick={() => attempt(signIn)}>Sign in with Google</button>
      <p className="or">or use an email and password</p>
      <form className="item-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="sign-in-email">Email</label>
        <input id="sign-in-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="sign-in-password">Password</label>
        <input
          id="sign-in-password" type="password" autoComplete={isNew ? "new-password" : "current-password"}
          value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isNew ? "At least 8 characters" : ""}
        />
        <div className="form-buttons">
          <button className="primary" type="submit" disabled={busy}>{isNew ? "Create account" : "Sign in"}</button>
          <button type="button" disabled={busy} onClick={() => { setIsNew(!isNew); setError(""); setMessage(""); }}>
            {isNew ? "I have an account" : "I'm new"}
          </button>
        </div>
        {!isNew && <button type="button" className="link" disabled={busy} onClick={handleForgot}>Forgot password?</button>}
      </form>
      {message && <p className="message" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
