import { useEffect, useState, type FormEvent } from "react";
import { addAdmin, removeAdmin, watchAdminEmails } from "../admins.ts";

export function AdminEmails({ myEmail }: { myEmail: string }) {
  const [emails, setEmails] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");

  useEffect(() => watchAdminEmails(setEmails, () => setError("Couldn't load the admin list.")), []);

  function save(change: Promise<void>) {
    setError("");
    change.catch(() => setError("That didn't save. Try again."));
  }

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(typed.trim())) return setError("Type a full email address.");
    save(addAdmin(typed));
    setTyped("");
  }

  return (
    <section className="report">
      <h2>Who is an admin?</h2>
      <p>Anyone here can sign in, with Google or a password, and see the reports.</p>
      <ul>
        {emails.map((email) => (
          <li key={email}>
            <strong className="report-main">{email}</strong>
            {/* You can't remove yourself, so there's always at least one admin left. */}
            {email !== myEmail && (
              <button aria-label={`Remove ${email}`} onClick={() => save(removeAdmin(email))}>Remove</button>
            )}
          </li>
        ))}
      </ul>
      <form className="add-admin" onSubmit={handleAdd} noValidate>
        <label htmlFor="new-admin">Add an admin</label>
        <input id="new-admin" type="email" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="name@example.com" />
        <button type="submit">Add</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
