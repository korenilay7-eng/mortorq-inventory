/** Set by admins for each item. Left out means the usual hour. */
export interface LoanTimes {
  loanMinutes?: number;
  /** How much one extension adds. 0 means it can't be extended. */
  extendMinutes?: number;
}

export interface Item extends LoanTimes {
  id: string;
  name: string;
  category: string;
  notes: string;
  /** What still has to be confirmed in the shop, such as "Count" or "Size". Empty if nothing. */
  needsCheck: string;
  /** null means nobody has counted this item yet. */
  quantity: number | null;
  canCheckOut: boolean;
  /** How many are checked out right now. */
  out: number;
  /** The checkout that last moved "out". The rules use it to check every +1 or -1 is real. */
  lastCheckout?: string;
  /** A photo an admin added, stored as text. The first 150 items use files in public/items instead. */
  photo?: string;
}

/** Keeps its own copy of the times, so changing an item never moves a timer that's already running. */
export interface Checkout extends LoanTimes {
  id: string;
  itemId: string;
  itemName: string;
  personName: string;
  checkedOutAt: Date;
  extended: boolean;
  returnedAt: Date | null;
  /** An admin forgave this late return. The record stays, but it stops counting as a flag. */
  flagCleared?: boolean;
}
