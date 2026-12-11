// What this phone remembers between visits: your name, and the IDs of what you checked out.

const NAME_KEY = "inventory:name";
const CHECKOUTS_KEY = "inventory:checkouts";

export function savedName(): string {
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function saveName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
}

export function savedCheckoutIds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(CHECKOUTS_KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return []; // Damaged data shouldn't stop the app from opening.
  }
}

export function saveCheckoutIds(ids: string[]): void {
  localStorage.setItem(CHECKOUTS_KEY, JSON.stringify(ids));
}
