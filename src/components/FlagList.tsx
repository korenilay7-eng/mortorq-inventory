import { useState } from "react";
import type { PersonFlags } from "../loan.ts";
import type { Checkout } from "../types.ts";

interface Props {
  people: PersonFlags[];
  /** The late returns that can be cleared for one person, or for everyone if no name is given. */
  clearable: (personName?: string) => Checkout[];
  onClear: (checkouts: Checkout[]) => Promise<void>;
}

const EVERYONE = "everyone"; // can't be mixed up with a person: theirs starts with "person:"

export function FlagList({ people, clearable, onClear }: Props) {
  // Who we're asking "are you sure?" about, or "" for nobody.
  const [asking, setAsking] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function clear(checkouts: Checkout[]) {
    setBusy(true);
    setError("");
    try {
      await onClear(checkouts);
      setAsking("");
    } catch {
      setError("Those flags weren't cleared. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const confirm = (question: string, checkouts: Checkout[]) => (
    <div className="clear-flags">
      <p>{question} This can't be undone.</p>
      <button className="danger" disabled={busy} onClick={() => clear(checkouts)}>Yes, clear</button>
      <button disabled={busy} onClick={() => setAsking("")}>Keep</button>
    </div>
  );

  const all = clearable();
  return (
    <section className="report flags">
      <h2>Flags by person</h2>
      <p>Flags for things that are still out can be cleared once they're back.</p>
      <ul>
        {people.map(({ personName, flags }) => {
          const theirs = clearable(personName);
          const isAsking = asking === `person:${personName}`;
          return (
            <li key={personName}>
              <strong className="report-main">{personName}</strong>
              <p>{flags}</p>
              {theirs.length > 0 && !isAsking && (
                <button aria-label={`Clear ${personName}'s flags`} onClick={() => setAsking(`person:${personName}`)}>Clear</button>
              )}
              {isAsking && confirm(`Clear ${personName}'s flags for late returns?`, theirs)}
            </li>
          );
        })}
      </ul>
      {all.length > 0 && (asking === EVERYONE
        ? confirm("Start a new season? This clears everyone's flags for late returns.", all)
        : <button onClick={() => setAsking(EVERYONE)}>Start a new season</button>)}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
