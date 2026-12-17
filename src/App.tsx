import { useMemo } from "react";
import { AddedPhotos } from "./components/ItemPhoto.tsx";
import { useItems } from "./hooks/useItems.ts";
import { useOnline } from "./hooks/useOnline.ts";
import { usePage } from "./hooks/usePage.ts";
import { AdminPage } from "./pages/AdminPage.tsx";
import { CheckOutPage } from "./pages/CheckOutPage.tsx";
import { CreditsPage } from "./pages/CreditsPage.tsx";
import { InventoryPage } from "./pages/InventoryPage.tsx";

const LINKS = [
  ["checkout", "Check out"],
  ["inventory", "Inventory"],
  ["admin", "Admin"],
] as const;

export function App() {
  const { page, itemId } = usePage();
  const { items, failed } = useItems();
  const online = useOnline();
  const photos = useMemo(
    () => Object.fromEntries((items ?? []).flatMap((item) => (item.photo ? [[item.id, item.photo]] : []))),
    [items],
  );

  return (
    <AddedPhotos value={photos}>
      <header className="top">
        <a className="wordmark" href="#inventory">MorTorq <span>1515</span></a>
        <nav aria-label="Main">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={page === id ? "page" : undefined}>{label}</a>
          ))}
        </nav>
      </header>
      {!online && (
        <p className="offline" role="status">No wifi. Your timers still work, and changes will send when you're back online.</p>
      )}
      {/* A new key on each page replays the page's entrance animation. */}
      <main key={page}>
        {failed && <p className="error" role="alert">Couldn't load the inventory. Check your connection and reload.</p>}
        {!items && !failed && <p>Loading the inventory…</p>}
        {items && page === "checkout" && <CheckOutPage items={items} startingItemId={itemId} />}
        {items && page === "inventory" && <InventoryPage items={items} />}
        {items && page === "admin" && <AdminPage items={items} />}
        {page === "credits" && <CreditsPage />}
      </main>
      <footer><a href="#credits">Photo credits</a></footer>
    </AddedPhotos>
  );
}
