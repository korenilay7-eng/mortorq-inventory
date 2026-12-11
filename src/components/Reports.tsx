import { useEffect, useState, type ReactNode } from "react";
import { giveBack, watchReturned, watchUnreturned } from "../checkouts.ts";
import { useNow } from "../hooks/useNow.ts";
import { countFlags, dueAt, formatDuration, isOverdue, msLeft, wasReturnedLate } from "../loan.ts";
import type { Checkout } from "../types.ts";
import { ItemPhoto } from "./ItemPhoto.tsx";

function formatDate(date: Date): string {
  return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

interface ListProps {
  title: string;
  empty: string;
  checkouts: Checkout[];
  detail: (checkout: Checkout) => string;
  action?: (checkout: Checkout) => ReactNode;
  flagged?: boolean;
}

function CheckoutList({ title, empty, checkouts, detail, action, flagged = false }: ListProps) {
  return (
    <section className={flagged && checkouts.length > 0 ? "report report--flagged" : "report"}>
      <h2>{title} ({checkouts.length})</h2>
      {checkouts.length === 0 && <p>{empty}</p>}
      <ul>
        {checkouts.map((checkout) => (
          <li key={checkout.id}>
            <ItemPhoto itemId={checkout.itemId} />
            <div className="report-main">
              <strong>{checkout.personName}</strong>
              <p>{checkout.itemName}</p>
            </div>
            <p className="report-detail">{detail(checkout)}</p>
            {action?.(checkout)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Reports() {
  const [unreturned, setUnreturned] = useState<Checkout[] | null>(null);
  const [returned, setReturned] = useState<Checkout[]>([]);
  const [error, setError] = useState("");
  const now = useNow();

  useEffect(() => {
    const fail = () => setError("Couldn't load the report. Check your connection and reload.");
    const stopUnreturned = watchUnreturned(setUnreturned, fail);
    const stopReturned = watchReturned(setReturned, fail);
    return () => {
      stopUnreturned();
      stopReturned();
    };
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!unreturned) return <p>Loading the report…</p>;

  const soonestDueFirst = [...unreturned].sort((a, b) => dueAt(a).getTime() - dueAt(b).getTime());
  const overdue = soonestDueFirst.filter((c) => isOverdue(c, now));
  const onTime = soonestDueFirst.filter((c) => !isOverdue(c, now));
  const late = returned.filter(wasReturnedLate);
  const people = countFlags([...overdue, ...late]);

  const markReturned = (checkout: Checkout) => (
    <button
      aria-label={`Mark ${checkout.personName}'s ${checkout.itemName} returned`}
      onClick={() => giveBack(checkout).catch(() => setError("That didn't save. Reload and try again."))}
    >
      Mark returned
    </button>
  );

  return (
    <>
      <CheckoutList
        title="Not returned" empty="Everything is back on time." checkouts={overdue} action={markReturned} flagged
        detail={(c) => `${formatDuration(msLeft(c, now))} late. Due ${formatDate(dueAt(c))}`}
      />
      <CheckoutList
        title="Out right now" empty="Nothing else is out." checkouts={onTime} action={markReturned}
        detail={(c) => `${formatDuration(msLeft(c, now))} left${c.extended ? ", extended" : ""}`}
      />
      <CheckoutList
        title="Returned late" empty="Nobody has returned anything late." checkouts={late}
        detail={(c) => `${formatDuration(msLeft(c, c.returnedAt!))} late. Returned ${formatDate(c.returnedAt!)}`}
      />
      {people.length > 0 && (
        <section className="report">
          <h2>Flags by person</h2>
          <ul>
            {people.map(({ personName, flags }) => (
              <li key={personName}>
                <strong className="report-main">{personName}</strong>
                <p>{flags}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
