import { useState, type CSSProperties } from "react";
import { ItemPhoto } from "../components/ItemPhoto.tsx";
import { Picker } from "../components/Picker.tsx";
import { noneLeft } from "../loan.ts";
import type { Item } from "../types.ts";

function stockText(item: Item): string {
  if (!item.canCheckOut) return "Not for checkout";
  if (item.quantity === null) return item.out === 0 ? "In the shop" : `${item.out} out`;
  return `${Math.max(0, item.quantity - item.out)} of ${item.quantity} left`;
}

function stockState(item: Item): "in" | "some-out" | "gone" {
  if (noneLeft(item) || !item.canCheckOut) return "gone";
  return item.out > 0 ? "some-out" : "in";
}

function ItemCard({ item, order }: { item: Item; order: number }) {
  // Cards come in one after another. Past the first screenful they all come in together.
  return (
    <li className="item" style={{ "--order": Math.min(order, 16) } as CSSProperties}>
      <ItemPhoto itemId={item.id} />
      <h3>{item.name}</h3>
      <p className={`stock stock--${stockState(item)}`}>{stockText(item)}</p>
      {item.notes && <p className="notes">{item.notes}</p>}
      {item.canCheckOut && !noneLeft(item) && (
        <a href={`#checkout/${item.id}`} aria-label={`Check out ${item.name}`}>Check out</a>
      )}
    </li>
  );
}

export function InventoryPage({ items }: { items: Item[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const categories = [...new Set(items.map((item) => item.category))].sort();
  const words = search.toLowerCase().trim();
  const shown = items.filter(
    (item) =>
      (category === "" || item.category === category) &&
      `${item.name} ${item.notes}`.toLowerCase().includes(words),
  );
  const outNow = items.reduce((total, item) => total + item.out, 0);

  return (
    <>
      <h1>Shop inventory</h1>
      <p className="summary">{items.length} items, {outNow} checked out right now</p>

      <div className="filters">
        <label>
          Search
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Caliper, wire, drill" />
        </label>
        <div className="filter">
          <label htmlFor="category">Category</label>
          <Picker
            id="category" value={category} onChange={setCategory} placeholder="All categories"
            options={[{ value: "", label: "All categories" }, ...categories.map((name) => ({ value: name, label: name }))]}
          />
        </div>
      </div>

      {shown.length === 0 && <p>Nothing matches. Try a shorter word or another category.</p>}
      <ul className="items">
        {shown.map((item, order) => <ItemCard key={item.id} item={item} order={order} />)}
      </ul>
    </>
  );
}
