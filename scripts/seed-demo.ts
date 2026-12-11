// Fills the practice database for "npm run demo". Can't touch the real one: it only knows the
// emulator's address on this computer.

import { readFileSync } from "node:fs";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, Timestamp, type Firestore } from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-mortorq",
  firestore: { host: "127.0.0.1", port: 8080 },
});

const minutesAgo = (minutes: number) => Timestamp.fromMillis(Date.now() - minutes * 60_000);

// Timers last 1 minute in the demo, so one of these is overdue and the other came back late.
const checkouts = [
  { itemId: "torque-wrenches", itemName: "Torque wrenches", personName: "Demo Dana", checkedOutAt: minutesAgo(47), returnedAt: null },
  { itemId: "caliper", itemName: "Caliper", personName: "Demo Riley", checkedOutAt: minutesAgo(90), returnedAt: minutesAgo(60) },
];

await env.withSecurityRulesDisabled(async (context) => {
  const db = context.firestore() as unknown as Firestore;
  const items = JSON.parse(readFileSync("data/inventory.json", "utf8"));
  for (const { id, ...item } of items) {
    const out = checkouts.filter((c) => c.itemId === id && c.returnedAt === null).length;
    await setDoc(doc(db, "items", id), { ...item, out });
  }
  for (const checkout of checkouts) {
    await setDoc(doc(db, "checkouts", `demo-${checkout.itemId}`), { ...checkout, extended: false });
  }
  await setDoc(doc(db, "admins/admin@example.com"), {});
});

// A pretend Google account to sign in with.
const account = JSON.stringify({ sub: "demo-admin", email: "admin@example.com", email_verified: true, name: "Demo Admin" });
await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    postBody: `id_token=${encodeURIComponent(account)}&providerId=google.com`,
    requestUri: "http://localhost",
    returnSecureToken: true,
  }),
});

await env.cleanup();
console.log("\nDemo ready. On the Admin page, sign in as Demo Admin.\n");
process.exit(0);
