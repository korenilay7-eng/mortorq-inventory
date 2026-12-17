import { useState } from "react";
import { refreshVisitor, sendVerification, signOut } from "../admins.ts";

/** Shown to a new email account until its owner presses the link we sent. */
export function CheckEmail({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function attempt(action: () => Promise<string>) {
    setMessage("");
    setError("");
    try {
      setMessage(await action());
    } catch {
      setError("That didn't work. Wait a minute, then try again.");
    }
  }

  return (
    <div className="sign-in">
      <h1>Check your email</h1>
      <p>We sent a link to {email} to make sure it's yours. Open it, then come back here. It may be in spam.</p>
      <button
        className="primary"
        onClick={() => attempt(async () => ((await refreshVisitor()) ? "" : "Not yet. Open the link in the email first."))}
      >
        I opened the link
      </button>
      <button onClick={() => attempt(async () => { await sendVerification(); return "Sent again."; })}>Send it again</button>
      <button onClick={signOut}>Sign out</button>
      {message && <p className="message" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
