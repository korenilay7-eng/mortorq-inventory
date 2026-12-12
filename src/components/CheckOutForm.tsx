import { useState, type FormEvent } from "react";
import { cleanName, LOAN_MS, noneLeft } from "../loan.ts";
import { savedName, saveName } from "../thisPhone.ts";
import type { Item } from "../types.ts";
import { ItemPhoto } from "./ItemPhoto.tsx";

interface Props {
  items: Item[];
  startingItemId: string;
  onCheckOut: (item: Item, personName: string) => void;
}

const loanLength = LOAN_MS === 3_600_000 ? "1 hour" : `${LOAN_MS / 60_000} min`;

export function CheckOutForm({ items, startingItemId, onCheckOut }: Props) {
  const [name, setName] = useState(savedName);
  const [itemId, setItemId] = useState(startingItemId);
  const [tried, setTried] = useState(false);

  const available = items.filter((item) => item.canCheckOut);
  const categories = [...new Set(available.map((item) => item.category))].sort();
  const item = available.find((candidate) => candidate.id === itemId);
  const person = cleanName(name);

  const nameError = tried && !person ? "Type your first and last name." : "";
  let itemError = "";
  if (item && noneLeft(item)) itemError = `All of the ${item.name.toLowerCase()} are out. Pick something else.`;
  else if (tried && !item) itemError = "Pick an item.";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!person || !item || noneLeft(item)) return;
    saveName(person);
    onCheckOut(item, person);
    setItemId("");
    setTried(false);
  }

  return (
    <form className="checkout-form" onSubmit={handleSubmit} noValidate>
      <h1>Check something out</h1>

      <label htmlFor="name">Your name</label>
      <input
        id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoCapitalize="words"
        placeholder="First and last" maxLength={60} aria-invalid={nameError !== ""} aria-describedby="name-error"
      />
      <p className="error" id="name-error">{nameError}</p>

      <label htmlFor="item">Item</label>
      <select
        id="item" value={item ? itemId : ""} onChange={(e) => setItemId(e.target.value)}
        aria-invalid={itemError !== ""} aria-describedby="item-error"
      >
        <option value="">Pick an item</option>
        {categories.map((category) => (
          <optgroup key={category} label={category}>
            {available.filter((i) => i.category === category).map((i) => (
              <option key={i.id} value={i.id} disabled={noneLeft(i)}>
                {i.name}{noneLeft(i) ? " (all out)" : ""}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <p className="error" id="item-error">{itemError}</p>

      {item && (
        <div className="picked" key={item.id}>
          <ItemPhoto itemId={item.id} />
          <div>
            <strong>{item.name}</strong>
            {item.notes && <p>{item.notes}</p>}
          </div>
        </div>
      )}

      <button className="primary" type="submit">Check out for {loanLength}</button>
    </form>
  );
}
