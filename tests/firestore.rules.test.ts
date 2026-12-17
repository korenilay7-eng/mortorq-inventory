// Tries to break the database rules. Run with: npm run test:rules

import { readFileSync } from "node:fs";
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection, deleteDoc, doc, getDoc, getDocs, increment, serverTimestamp, setDoc, setLogLevel, Timestamp, updateDoc,
  writeBatch, type Firestore,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { loadStartingInventory } from "../src/items.ts";

// Lets the app's own code run against the test database.
const app = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("../src/firebase.ts", () => ({ get db() { return app.db; } }));

const HOUR = 3_600_000;
let env: RulesTestEnvironment;

beforeAll(async () => {
  setLogLevel("silent"); // refused writes are expected here, so don't print them
  env = await initializeTestEnvironment({
    projectId: "demo-mortorq",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(() => env.cleanup());

const item = { name: "Ladders", category: "Pit", notes: "", needsCheck: "", quantity: 1, canCheckOut: true, out: 0 };

async function setUp(write: (db: Firestore) => Promise<unknown>) {
  await env.withSecurityRulesDisabled(async (context) => {
    await write(context.firestore() as unknown as Firestore);
  });
}

beforeEach(async () => {
  await env.clearFirestore();
  await setUp(async (db) => {
    await setDoc(doc(db, "items/ladders"), item);
    await setDoc(doc(db, "items/mural"), { ...item, name: "Memorial mural", canCheckOut: false });
    await setDoc(doc(db, "admins/lead@example.com"), {});
  });
});

const visitor = () => env.unauthenticatedContext().firestore() as unknown as Firestore;
const signedIn = (email: string, verified = true) =>
  env.authenticatedContext("user", { email, email_verified: verified }).firestore() as unknown as Firestore;
const admin = () => signedIn("lead@example.com");

const newCheckout = () => ({
  itemId: "ladders", itemName: "Ladders", personName: "Sam Lee",
  checkedOutAt: serverTimestamp() as unknown, extended: false, returnedAt: null as unknown,
});

function checkOut(db: Firestore, id: string, changes = {}) {
  const checkout = { ...newCheckout(), ...changes };
  const batch = writeBatch(db);
  batch.set(doc(db, "checkouts", id), checkout);
  batch.update(doc(db, "items", checkout.itemId), { out: increment(1), lastCheckout: id });
  return batch.commit();
}

function giveBack(db: Firestore, id: string) {
  const batch = writeBatch(db);
  batch.update(doc(db, "checkouts", id), { returnedAt: serverTimestamp() });
  batch.update(doc(db, "items/ladders"), { out: increment(-1), lastCheckout: id });
  return batch.commit();
}

/** A checkout that started some hours ago, put straight into the database. */
const startedHoursAgo = (hours: number, changes = {}) =>
  setUp(async (db) => {
    const checkedOutAt = Timestamp.fromMillis(Date.now() - hours * HOUR);
    await setDoc(doc(db, "checkouts/old"), { ...newCheckout(), checkedOutAt, ...changes });
    await updateDoc(doc(db, "items/ladders"), { out: 1 });
  });

describe("checking out", () => {
  it("works without signing in", async () => {
    await assertSucceeds(checkOut(visitor(), "a"));
  });

  it("refuses a second person when the last one is gone", async () => {
    await checkOut(visitor(), "a");
    await assertFails(checkOut(visitor(), "b"));
  });

  it("lets only one person win when two tap at the same moment", async () => {
    const results = await Promise.allSettled([checkOut(visitor(), "a"), checkOut(visitor(), "b")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await getDoc(doc(visitor(), "items/ladders"))).data()?.out).toBe(1);
  });

  it("refuses a checkout that skips the item count", async () => {
    await assertFails(setDoc(doc(visitor(), "checkouts/a"), newCheckout()));
  });

  it.each([
    ["a faked start time", { checkedOutAt: Timestamp.fromMillis(Date.now() + HOUR) }],
    ["no name", { personName: "" }],
    ["a name that isn't text", { personName: 42 }],
    ["a free extension", { extended: true }],
    ["the wrong item name", { itemName: "Something else" }],
    ["an extra field", { isAdmin: true }],
    ["an item that stays put", { itemId: "mural", itemName: "Memorial mural" }],
  ])("refuses %s", async (_what, changes) => {
    await assertFails(checkOut(visitor(), "a", changes));
  });
});

describe("extending", () => {
  it("works once in the first hour, then never again", async () => {
    await startedHoursAgo(0.5);
    await assertSucceeds(updateDoc(doc(visitor(), "checkouts/old"), { extended: true }));
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { extended: false }));
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { extended: true, checkedOutAt: serverTimestamp() }));
  });

  it("is refused after the hour is up", async () => {
    await startedHoursAgo(1.1);
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { extended: true }));
  });
});

describe("items with their own times", () => {
  beforeEach(() => setUp((db) => updateDoc(doc(db, "items/ladders"), { loanMinutes: 180, extendMinutes: 30 })));

  it("makes a checkout use exactly the item's times", async () => {
    await assertFails(checkOut(visitor(), "a"));
    await assertFails(checkOut(visitor(), "a", { loanMinutes: 9999, extendMinutes: 30 }));
    await assertFails(checkOut(visitor(), "a", { loanMinutes: 180, extendMinutes: 9999 }));
    await assertSucceeds(checkOut(visitor(), "a", { loanMinutes: 180, extendMinutes: 30 }));
  });

  it("can't make up a longer time for a normal item", async () => {
    await setUp((db) => setDoc(doc(db, "items/ladders"), item));
    await assertFails(checkOut(visitor(), "a", { loanMinutes: 180 }));
  });

  it("allows an extension until the item's own time is up", async () => {
    await startedHoursAgo(2, { loanMinutes: 180, extendMinutes: 30 });
    await assertSucceeds(updateDoc(doc(visitor(), "checkouts/old"), { extended: true }));
    await startedHoursAgo(3.1, { loanMinutes: 180, extendMinutes: 30 });
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { extended: true }));
  });

  it("refuses an extension when the item doesn't allow one", async () => {
    await startedHoursAgo(0.5, { extendMinutes: 0 });
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { extended: true }));
  });

  it("can't change the time on a running checkout", async () => {
    await startedHoursAgo(0.5);
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { loanMinutes: 9999 }));
  });
});

describe("returning", () => {
  it("works, even late, and frees the item", async () => {
    await startedHoursAgo(3);
    await assertSucceeds(giveBack(visitor(), "old"));
    await assertSucceeds(checkOut(visitor(), "next"));
  });

  it("can't be done twice", async () => {
    await startedHoursAgo(0.5);
    await giveBack(visitor(), "old");
    await assertFails(giveBack(visitor(), "old"));
  });

  it("can't be backdated to dodge a flag", async () => {
    await startedHoursAgo(3);
    const db = visitor();
    const batch = writeBatch(db);
    batch.update(doc(db, "checkouts/old"), { returnedAt: Timestamp.fromMillis(Date.now() - 2.5 * HOUR) });
    batch.update(doc(db, "items/ladders"), { out: increment(-1), lastCheckout: "old" });
    await assertFails(batch.commit());
  });
});

describe("dodging a flag", () => {
  it("can't change the name on a checkout", async () => {
    await startedHoursAgo(3);
    await assertFails(updateDoc(doc(visitor(), "checkouts/old"), { personName: "Someone Else" }));
  });

  it("can't delete a checkout, even as an admin", async () => {
    await startedHoursAgo(3);
    await assertFails(deleteDoc(doc(visitor(), "checkouts/old")));
    await assertFails(deleteDoc(doc(admin(), "checkouts/old")));
  });
});

describe("the out count", () => {
  beforeEach(() => setUp((db) => setDoc(doc(db, "items/drills"), { ...item, name: "Drills", quantity: null })));

  /** Changes only the count, the way someone cheating would. */
  const moveCount = (itemId: string, by: number, lastCheckout?: string) =>
    updateDoc(doc(visitor(), "items", itemId), { out: increment(by), ...(lastCheckout && { lastCheckout }) });

  const outOf = async (itemId: string) => (await getDoc(doc(visitor(), "items", itemId))).data()?.out;

  it("can't go up without a checkout", async () => {
    await assertFails(moveCount("ladders", 1));
    await assertFails(moveCount("ladders", 1, "made-up"));
  });

  it("can't go down without a return", async () => {
    await startedHoursAgo(0.5);
    await assertFails(moveCount("ladders", -1));
    await assertFails(moveCount("ladders", -1, "old"));
    expect(await outOf("ladders")).toBe(1);
  });

  it("can't reuse an old checkout to go up", async () => {
    await checkOut(visitor(), "a");
    await giveBack(visitor(), "a");
    await assertFails(moveCount("ladders", 1, "a"));
  });

  it("can't reuse an already returned checkout to go down", async () => {
    await checkOut(visitor(), "a");
    await giveBack(visitor(), "a");
    await checkOut(visitor(), "b");
    await assertFails(moveCount("ladders", -1, "a"));
    expect(await outOf("ladders")).toBe(1);
  });

  it("can't use another item's checkout to go up", async () => {
    await checkOut(visitor(), "a");
    await assertFails(moveCount("drills", 1, "a"));
    // Not even by sneaking it into the same save as a real checkout.
    const db = visitor();
    const batch = writeBatch(db);
    batch.set(doc(db, "checkouts/b"), { ...newCheckout(), itemId: "drills", itemName: "Drills" });
    batch.update(doc(db, "items/drills"), { out: increment(1), lastCheckout: "b" });
    batch.update(doc(db, "items/ladders"), { out: increment(1), lastCheckout: "b" });
    await assertFails(batch.commit());
  });

  it("can't use another item's return to go down", async () => {
    await checkOut(visitor(), "a", { itemId: "drills", itemName: "Drills" });
    await startedHoursAgo(0.5);
    const db = visitor();
    const batch = writeBatch(db);
    batch.update(doc(db, "checkouts/old"), { returnedAt: serverTimestamp() });
    batch.update(doc(db, "items/ladders"), { out: increment(-1), lastCheckout: "old" });
    batch.update(doc(db, "items/drills"), { out: increment(-1), lastCheckout: "old" });
    await assertFails(batch.commit());
    expect(await outOf("drills")).toBe(1);
  });

  it("can't change anything else at the same time", async () => {
    const db = visitor();
    const batch = writeBatch(db);
    batch.set(doc(db, "checkouts/a"), newCheckout());
    batch.update(doc(db, "items/ladders"), { out: increment(1), lastCheckout: "a", quantity: 99 });
    await assertFails(batch.commit());
  });

  it("still goes up and down with a normal checkout and return", async () => {
    await assertSucceeds(checkOut(visitor(), "a"));
    expect(await outOf("ladders")).toBe(1);
    await assertSucceeds(giveBack(visitor(), "a"));
    expect(await outOf("ladders")).toBe(0);
  });

  it("still lets a checkout from before this update be returned", async () => {
    // startedHoursAgo saves the item with no lastCheckout, like every item before this update.
    await startedHoursAgo(3);
    expect((await getDoc(doc(visitor(), "items/ladders"))).data()?.lastCheckout).toBeUndefined();
    await assertSucceeds(giveBack(visitor(), "old"));
    expect(await outOf("ladders")).toBe(0);
  });

  it("still lets an admin press Mark returned", async () => {
    await startedHoursAgo(3);
    await assertSucceeds(giveBack(admin(), "old"));
  });

  it("still lets an admin edit an item, or fix the count by hand", async () => {
    await assertSucceeds(updateDoc(doc(admin(), "items/ladders"), { name: "Step ladders", loanMinutes: 30 }));
    await assertSucceeds(updateDoc(doc(admin(), "items/ladders"), { out: 0 }));
  });

  it("refuses the old version of the site, which doesn't send lastCheckout", async () => {
    const db = visitor();
    const oldCheckOut = writeBatch(db);
    oldCheckOut.set(doc(db, "checkouts/a"), newCheckout());
    oldCheckOut.update(doc(db, "items/ladders"), { out: increment(1) });
    await assertFails(oldCheckOut.commit());

    await startedHoursAgo(0.5);
    const oldGiveBack = writeBatch(db);
    oldGiveBack.update(doc(db, "checkouts/old"), { returnedAt: serverTimestamp() });
    oldGiveBack.update(doc(db, "items/ladders"), { out: increment(-1) });
    await assertFails(oldGiveBack.commit());
  });
});

describe("clearing flags", () => {
  const clear = (db: Firestore, changes = {}) => updateDoc(doc(db, "checkouts/old"), { flagCleared: true, ...changes });

  it("works for an admin once the item is back", async () => {
    await startedHoursAgo(3);
    await giveBack(visitor(), "old");
    await assertSucceeds(clear(admin()));
  });

  it("is refused for everyone else", async () => {
    await startedHoursAgo(3);
    await giveBack(visitor(), "old");
    await assertFails(clear(visitor()));
    await assertFails(clear(signedIn("student@example.com")));
  });

  it("is refused while the item is still out", async () => {
    await startedHoursAgo(3);
    await assertFails(clear(admin()));
  });

  it("can't change anything else on the record", async () => {
    await startedHoursAgo(3);
    await giveBack(visitor(), "old");
    await assertFails(clear(admin(), { personName: "Someone Else" }));
    await assertFails(clear(admin(), { flagCleared: "yes" }));
  });

  it("can't be set ahead of time on a new checkout", async () => {
    await assertFails(checkOut(visitor(), "a", { flagCleared: true }));
  });

  it("can clear a whole season at once", async () => {
    await setUp(async (db) => {
      const batch = writeBatch(db);
      for (let i = 0; i < 500; i++) batch.set(doc(db, `checkouts/late${i}`), { ...newCheckout(), returnedAt: Timestamp.now() });
      await batch.commit();
    });
    const db = admin();
    const batch = writeBatch(db);
    for (let i = 0; i < 500; i++) batch.update(doc(db, `checkouts/late${i}`), { flagCleared: true });
    await assertSucceeds(batch.commit());
  });
});

describe("loading the starting items", () => {
  it("adds what's missing and leaves what's there alone", async () => {
    const torque = { ...item, name: "Torque wrenches", quantity: 3, out: 2 };
    await setUp((db) => setDoc(doc(db, "items/torque-wrenches"), torque));
    app.db = admin();
    await loadStartingInventory();
    expect((await getDoc(doc(visitor(), "items/torque-wrenches"))).data()).toEqual(torque);
    expect((await getDoc(doc(visitor(), "items/caliper"))).data()?.out).toBe(0);
  });
});

describe("the admin report", () => {
  it("opens for an email on the admin list", async () => {
    await assertSucceeds(getDocs(collection(admin(), "checkouts")));
    await assertSucceeds(getDocs(collection(signedIn("Lead@Example.com"), "checkouts")));
  });

  it("is refused for everyone else", async () => {
    await assertFails(getDocs(collection(visitor(), "checkouts")));
    await assertFails(getDocs(collection(signedIn("student@example.com"), "checkouts")));
    await assertFails(getDocs(collection(signedIn("lead@example.com", false), "checkouts")));
  });

  it("lets a phone look up its own checkout", async () => {
    await startedHoursAgo(0.5);
    await assertSucceeds(getDoc(doc(visitor(), "checkouts/old")));
  });
});

describe("admin powers", () => {
  it("lets only admins add items", async () => {
    await assertSucceeds(setDoc(doc(admin(), "items/new"), item));
    await assertFails(setDoc(doc(visitor(), "items/new2"), item));
    await assertFails(setDoc(doc(signedIn("student@example.com"), "items/new2"), item));
    await assertFails(setDoc(doc(admin(), "items/new2"), { ...item, quantity: -1 }));
  });

  it("lets only admins change an item's times, within limits", async () => {
    const ladders = (db: Firestore) => doc(db, "items/ladders");
    await assertSucceeds(updateDoc(ladders(admin()), { loanMinutes: 30, extendMinutes: 0 }));
    await assertFails(updateDoc(ladders(visitor()), { loanMinutes: 30 }));
    await assertFails(updateDoc(ladders(admin()), { loanMinutes: 0 }));
    await assertFails(updateDoc(ladders(admin()), { loanMinutes: 10081 }));
    await assertFails(updateDoc(ladders(admin()), { extendMinutes: -1 }));
  });

  it("lets only admins remove items, and never one that's out", async () => {
    await assertFails(deleteDoc(doc(visitor(), "items/mural")));
    await assertSucceeds(deleteDoc(doc(admin(), "items/mural")));
    await checkOut(visitor(), "a");
    await assertFails(deleteDoc(doc(admin(), "items/ladders")));
  });

  it("lets anyone check out an item an admin added", async () => {
    await setDoc(doc(admin(), "items/new"), { ...item, name: "Heat gun" });
    await assertSucceeds(checkOut(visitor(), "a", { itemId: "new", itemName: "Heat gun" }));
  });

  it("lets only admins add admins", async () => {
    await assertSucceeds(setDoc(doc(admin(), "admins/new@example.com"), {}));
    const student = signedIn("student@example.com");
    await assertFails(setDoc(doc(student, "admins/student@example.com"), {}));
    await assertFails(getDocs(collection(student, "admins")));
  });

  it("lets only admins change how many we own", async () => {
    await assertSucceeds(updateDoc(doc(admin(), "items/ladders"), { quantity: 5 }));
    await assertFails(updateDoc(doc(visitor(), "items/ladders"), { quantity: 5 }));
    await assertFails(updateDoc(doc(admin(), "items/ladders"), { quantity: -1 }));
  });
});
