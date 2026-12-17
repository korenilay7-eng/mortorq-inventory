import { useState } from "react";
import { extendMinutes, formatLength, loanMinutes } from "../loan.ts";
import type { Item } from "../types.ts";
import { ItemForm } from "./ItemForm.tsx";
import { ItemPhoto } from "./ItemPhoto.tsx";

function settingsText(item: Item): string {
  if (!item.canCheckOut) return "Not for checkout";
  const more = extendMinutes(item);
  return `${formatLength(loanMinutes(item))}, ${more > 0 ? `plus ${formatLength(more)}` : "no extension"}`;
}

/** Where admins add, change and remove items. */
export function InventoryConfig({ items }: { items: Item[] }) {
  // Which item's form is open: an item's ID, "new", or "" for the list.
  const [open, setOpen] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  function show(which: string) {
    setMessage("");
    setOpen(which);
    window.scrollTo(0, 0);
  }

  const editing = items.find((item) => item.id === open);
  if (editing || open === "new") {
    return (
      <ItemForm
        key={open} item={editing} items={items} onClose={() => show("")}
        onDone={(text) => {
          show("");
          setMessage(text);
        }}
      />
    );
  }

  const words = search.toLowerCase().trim();
  const shown = items.filter((item) => item.name.toLowerCase().includes(words));

  return (
    <section className="report">
      <h2>Inventory Config</h2>
      <p>Add, change or remove items, and set how long each one can be borrowed.</p>
      <p role="status" className="message">{message}</p>
      <div className="config-top">
        <input
          type="search" aria-label="Find an item" placeholder="Find an item"
          value={search} onChange={(e) => setSearch(e.target.value)}
        />
        <button className="primary" onClick={() => show("new")}>Add an item</button>
      </div>
      {shown.length === 0 && <p>Nothing matches.</p>}
      <ul>
        {shown.map((item) => (
          <li key={item.id}>
            <ItemPhoto itemId={item.id} />
            <div className="report-main">
              <strong>{item.name}</strong>
              <p className="report-detail">{settingsText(item)}</p>
            </div>
            <button aria-label={`Edit ${item.name}`} onClick={() => show(item.id)}>Edit</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
