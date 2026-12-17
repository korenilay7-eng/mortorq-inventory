export interface Item {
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
  /** A photo an admin added, stored as text. The first 150 items use files in public/items instead. */
  photo?: string;
}

export interface Checkout {
  id: string;
  itemId: string;
  itemName: string;
  personName: string;
  checkedOutAt: Date;
  extended: boolean;
  returnedAt: Date | null;
}
