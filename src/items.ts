import { addDoc, collection, deleteDoc, doc, onSnapshot, runTransaction, updateDoc } from "firebase/firestore";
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

/**
 * First-time setup: copies the team spreadsheet into the database. Admins only.
 * It skips items that are already there, so it can never reset how many are out. A transaction
 * checks the server, not this phone's copy, and starts over if someone else changes an item meanwhile.
 */
export async function loadStartingInventory(): Promise<void> {
  const { default: startingItems } = await import("../data/inventory.json");
  await runTransaction(db, async (transaction) => {
    const saved = await Promise.all(startingItems.map(({ id }) => transaction.get(doc(db, "items", id))));
    startingItems.forEach(({ id: _id, ...item }, index) => {
      if (!saved[index].exists()) transaction.set(saved[index].ref, { ...item, out: 0 });
    });
  });
}
