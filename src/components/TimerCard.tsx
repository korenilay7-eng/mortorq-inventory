import { useEffect, useState } from "react";
import { extend, giveBack, watchCheckout } from "../checkouts.ts";
import { useNow } from "../hooks/useNow.ts";
import { allowedMs, canExtend, dueAt, extendMinutes, formatClock, formatLength, isOverdue, msLeft } from "../loan.ts";
import type { Checkout } from "../types.ts";
import { ItemPhoto } from "./ItemPhoto.tsx";

interface Props {
  checkoutId: string;
  /** Called once the item is back, or if the checkout never went through. */
  onFinished: (message: string) => void;
}

export function TimerCard({ checkoutId, onFinished }: Props) {
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [waitingToSend, setWaitingToSend] = useState(false);
  const [error, setError] = useState("");
  const now = useNow();

  // Only restarts for a different checkout. onFinished is left out on purpose: it's a new
  // function on every render, so listing it would restart the watcher every second.
  useEffect(() => {
    return watchCheckout(
      checkoutId,
      (latest, waiting) => {
        if (latest === null) return onFinished("That checkout didn't go through. Please try again.");
        if (latest.returnedAt && !waiting) return onFinished(`${latest.itemName} returned. Thanks!`);
        setCheckout(latest);
        setWaitingToSend(waiting);
      },
      () => setError("Couldn't load this checkout. Check your connection."),
    );
  }, [checkoutId]);

  if (!checkout) return error ? <p className="error" role="alert">{error}</p> : null;

  const returned = checkout.returnedAt !== null;
  const overdue = isOverdue(checkout, now);
  const left = msLeft(checkout, now);
  const total = allowedMs(checkout);
  const due = dueAt(checkout).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  function save(action: (checkout: Checkout) => Promise<void>) {
    setError("");
    action(checkout!).catch(() => setError("That didn't save. Please try again."));
  }

  return (
    <article className={`timer ${overdue ? "timer--overdue" : ""}`} aria-label={checkout.itemName}>
      <header>
        <ItemPhoto itemId={checkout.itemId} />
        <div>
          <h2>{checkout.itemName}</h2>
          <p>{checkout.personName}</p>
        </div>
      </header>

      {returned ? (
        <p className="timer-note">Return saved. It will send when you're back online.</p>
      ) : (
        <>
          <p className="clock" role="timer">{overdue ? `Late ${formatClock(left)}` : formatClock(left)}</p>
          <progress max={total} value={Math.max(0, Math.min(left, total))} aria-label="Time left" />
          <p className="timer-note">
            {overdue ? "Your name is flagged. Bring it back to stop the clock." : `Back by ${due}`}
          </p>
          <div className="timer-buttons">
            <button className="primary" onClick={() => save(giveBack)}>I returned it</button>
            {canExtend(checkout, now) && <button onClick={() => save(extend)}>Add {formatLength(extendMinutes(checkout))}</button>}
          </div>
          {waitingToSend && <p className="timer-note">Saved on this phone. Waiting to send.</p>}
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </article>
  );
}
