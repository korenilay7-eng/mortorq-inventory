import {
  collection, doc, increment, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, writeBatch,
  type DocumentSnapshot,
} from "firebase/firestore";
import { db } from "./firebase.ts";
import type { Checkout, Item } from "./types.ts";

function toCheckout(snapshot: DocumentSnapshot): Checkout {
  // A save that hasn't reached the server has no server time yet, so use the phone's best guess.
  const data = snapshot.data({ serverTimestamps: "estimate" })!;
  return {
    id: snapshot.id,
    itemId: data.itemId,
    itemName: data.itemName,
    personName: data.personName,
    checkedOutAt: data.checkedOutAt.toDate(),
    extended: data.extended,
    returnedAt: data.returnedAt?.toDate() ?? null,
    loanMinutes: data.loanMinutes,
    extendMinutes: data.extendMinutes,
    flagCleared: data.flagCleared,
  };
}

// A batch saves both changes or neither, so the item's count can't drift from the checkouts.
// The limit on the last item lives in firestore.rules, which is why nothing is checked here.
export function checkOut(item: Item, personName: string): { id: string; saved: Promise<void> } {
  const checkout = doc(collection(db, "checkouts"));
  const batch = writeBatch(db);
  batch.set(checkout, {
    itemId: item.id,
    itemName: item.name,
    personName,
    checkedOutAt: serverTimestamp(),
    extended: false,
    returnedAt: null,
    // The rules check that these match the item. Items nobody has set times for don't have them.
    ...(item.loanMinutes !== undefined && { loanMinutes: item.loanMinutes }),
    ...(item.extendMinutes !== undefined && { extendMinutes: item.extendMinutes }),
  });
  // lastCheckout tells the rules which checkout this +1 belongs to, so they can look it up.
  batch.update(doc(db, "items", item.id), { out: increment(1), lastCheckout: checkout.id });
  // With no wifi, "saved" waits until we're back online, so callers shouldn't make people wait on it.
  return { id: checkout.id, saved: batch.commit() };
}

export function extend(checkout: Checkout): Promise<void> {
  return updateDoc(doc(db, "checkouts", checkout.id), { extended: true });
}

export function giveBack(checkout: Checkout): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, "checkouts", checkout.id), { returnedAt: serverTimestamp() });
  // The same goes for -1: the rules check this checkout is being returned in this same save.
  batch.update(doc(db, "items", checkout.itemId), { out: increment(-1), lastCheckout: checkout.id });
  return batch.commit();
}

/** Admins only. The records stay, marked as cleared, so the history is never lost. */
export function clearFlags(checkouts: Checkout[]): Promise<void> {
  const batch = writeBatch(db); // holds 500, the most watchReturned ever gives us
  for (const { id } of checkouts) batch.update(doc(db, "checkouts", id), { flagCleared: true });
  return batch.commit();
}

/** Follows one checkout. onChange gets null if the server says it doesn't exist. */
export function watchCheckout(
  id: string,
  onChange: (checkout: Checkout | null, waitingToSend: boolean) => void,
  onError: () => void,
) {
  return onSnapshot(
    doc(db, "checkouts", id),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.exists()) onChange(toCheckout(snapshot), snapshot.metadata.hasPendingWrites);
      else if (!snapshot.metadata.fromCache) onChange(null, false);
    },
    onError,
  );
}

/** Admins only: everything that's still out. No limit, so an old unreturned item can't drop off. */
export function watchUnreturned(onChange: (checkouts: Checkout[]) => void, onError: () => void) {
  const unreturned = query(collection(db, "checkouts"), where("returnedAt", "==", null));
  return onSnapshot(unreturned, (snapshot) => onChange(snapshot.docs.map(toCheckout)), onError);
}

/** Admins only: the most recent returns. */
export function watchReturned(onChange: (checkouts: Checkout[]) => void, onError: () => void) {
  const returned = query(
    collection(db, "checkouts"), where("returnedAt", "!=", null), orderBy("returnedAt", "desc"), limit(500),
  );
  return onSnapshot(returned, (snapshot) => onChange(snapshot.docs.map(toCheckout)), onError);
}
