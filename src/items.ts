import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc, writeBatch } from "firebase/firestore";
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

/** What an admin can set. The photo is "" when there isn't one. */
export type ItemSettings = Omit<Required<Item>, "id" | "needsCheck" | "out" | "lastCheckout">;

/** Admins only. The database makes up the ID, so a new item can never replace an old one. */
export async function addItem(settings: ItemSettings): Promise<void> {
  await addDoc(collection(db, "items"), { ...settings, needsCheck: "", out: 0 });
}

export function changeItem(itemId: string, settings: ItemSettings): Promise<void> {
  return updateDoc(doc(db, "items", itemId), settings);
}

/** The rules refuse this while any are checked out, or those could never be returned. */
export function removeItem(itemId: string): Promise<void> {
  return deleteDoc(doc(db, "items", itemId));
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
