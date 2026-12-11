import { collection, doc, onSnapshot, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase.ts";
import type { Item } from "./types.ts";

/** Calls onItems now and again every time an item changes. Returns a function that stops it. */
export function watchItems(onItems: (items: Item[]) => void, onError: () => void) {
  return onSnapshot(
    collection(db, "items"),
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Item);
      onItems(items.sort((a, b) => a.name.localeCompare(b.name)));
    },
    onError,
  );
}

export function setQuantity(itemId: string, quantity: number | null): Promise<void> {
  return updateDoc(doc(db, "items", itemId), { quantity });
}

/** First-time setup: copies the team spreadsheet into an empty database. Admins only. */
export async function loadStartingInventory(): Promise<void> {
  const { default: startingItems } = await import("../data/inventory.json");
  const batch = writeBatch(db);
  for (const { id, ...item } of startingItems) {
    batch.set(doc(db, "items", id), { ...item, out: 0 });
  }
  await batch.commit();
}
