import { useState } from "react";
import { setQuantity } from "../items.ts";
import type { Item } from "../types.ts";

/** Where admins type in how many of each item the team owns. Saves when you leave a box. */
export function Counts({ items }: { items: Item[] }) {
  const [message, setMessage] = useState("");

  async function save(item: Item, typed: string) {
    const quantity = typed.trim() === "" ? null : Number(typed);
    if (quantity === item.quantity) return;
    if (quantity !== null && (!Number.isInteger(quantity) || quantity < 0)) {
      setMessage(`${item.name}: type a whole number, or leave it blank if it isn't counted.`);
      return;
    }
    try {
      await setQuantity(item.id, quantity);
      setMessage(`${item.name} saved.`);
    } catch {
      setMessage(`${item.name} didn't save. Check your connection.`);
    }
  }

  return (
    <section className="report">
      <h2>How many do we have?</h2>
      <p>Blank means nobody has counted it yet, so there's no limit on checkouts.</p>
      <p role="status" className="message">{message}</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <label className="report-main" htmlFor={`count-${item.id}`}>{item.name}</label>
            {item.needsCheck && <p className="report-detail">Check: {item.needsCheck.toLowerCase()}</p>}
            <input
              id={`count-${item.id}`} type="number" min={0} inputMode="numeric" defaultValue={item.quantity ?? ""}
              onBlur={(e) => save(item, e.target.value)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
