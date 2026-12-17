import { useEffect, useState } from "react";
import { signIn, signOut, watchVisitor, type Visitor } from "../admins.ts";
import { AdminEmails } from "../components/AdminEmails.tsx";
import { Counts } from "../components/Counts.tsx";
import { InventoryConfig } from "../components/InventoryConfig.tsx";
import { Reports } from "../components/Reports.tsx";
import { loadStartingInventory } from "../items.ts";
import type { Item } from "../types.ts";

const TABS = ["Reports", "Inventory Config", "Counts", "Admins"] as const;

export function AdminPage({ items }: { items: Item[] }) {
  const [visitor, setVisitor] = useState<Visitor>({ status: "loading" });
  const [tab, setTab] = useState<(typeof TABS)[number]>("Reports");
  const [error, setError] = useState("");

  useEffect(() => watchVisitor(setVisitor), []);

  if (visitor.status === "loading") return <p>Loading…</p>;

  if (visitor.status === "signed-out") {
    return (
      <div className="sign-in">
        <h1>Admin reports</h1>
        <p>Sign in to see who hasn't returned what.</p>
        <button className="primary" onClick={() => signIn().catch(() => setError("Sign-in didn't finish. Try again."))}>
          Sign in with Google
        </button>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    );
  }

  if (visitor.status === "not-admin") {
    return (
      <div className="sign-in">
        <h1>Admin reports</h1>
        <p>{visitor.email} isn't on the admin list. Ask an admin to add you, then sign in again.</p>
        <button onClick={signOut}>Sign out</button>
      </div>
    );
  }

  return (
    <>
      <div className="admin-top">
        <h1>Admin</h1>
        <button onClick={signOut}>Sign out</button>
      </div>
      <div className="tabs">
        {TABS.map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
        ))}
      </div>
      {items.length === 0 && (
        <section className="report">
          <h2>Set up the inventory</h2>
          <p>The database is empty. Load the items from the team spreadsheet?</p>
          <button
            className="primary"
            onClick={() => loadStartingInventory().catch(() => setError("The items didn't load. Try again."))}
          >
            Load items
          </button>
        </section>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {tab === "Reports" && <Reports />}
      {tab === "Counts" && <Counts items={items} />}
      {tab === "Inventory Config" && <InventoryConfig items={items} />}
      {tab === "Admins" && <AdminEmails myEmail={visitor.email} />}
    </>
  );
}
