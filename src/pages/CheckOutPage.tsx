import { useState } from "react";
import { checkOut } from "../checkouts.ts";
import { CheckOutForm } from "../components/CheckOutForm.tsx";
import { TimerCard } from "../components/TimerCard.tsx";
import { savedCheckoutIds, saveCheckoutIds } from "../thisPhone.ts";
import type { Item } from "../types.ts";

export function CheckOutPage({ items, startingItemId }: { items: Item[]; startingItemId: string }) {
  const [checkoutIds, setCheckoutIds] = useState(savedCheckoutIds);
  const [message, setMessage] = useState("");

  function updateIds(change: (ids: string[]) => string[]) {
    const ids = change(savedCheckoutIds());
    saveCheckoutIds(ids);
    setCheckoutIds(ids);
  }

  function handleFinished(id: string, text: string) {
    updateIds((ids) => ids.filter((other) => other !== id));
    setMessage(text);
  }

  function handleCheckOut(item: Item, personName: string) {
    const { id, saved } = checkOut(item, personName);
    updateIds((ids) => [id, ...ids]);
    setMessage("");
    window.scrollTo(0, 0);
    saved.catch(() => handleFinished(id, `${item.name} couldn't be checked out. Someone may have just taken the last one. Please try again.`));
  }

  return (
    <div className="checkout-page">
      {message && <p className="message" role="status">{message}</p>}
      {checkoutIds.map((id) => (
        <TimerCard key={id} checkoutId={id} onFinished={(text) => handleFinished(id, text)} />
      ))}
      <CheckOutForm key={startingItemId} items={items} startingItemId={startingItemId} onCheckOut={handleCheckOut} />
    </div>
  );
}
