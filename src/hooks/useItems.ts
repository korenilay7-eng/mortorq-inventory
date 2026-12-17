import { useEffect, useState } from "react";
import { watchItems } from "../items.ts";
import type { Item } from "../types.ts";

/** Every item, kept up to date. items is null until the first load finishes. */
export function useItems() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => watchItems(setItems, () => setFailed(true)), []);
  return { items, failed };
}
