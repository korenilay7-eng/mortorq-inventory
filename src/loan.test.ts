import { describe, expect, it } from "vitest";
import {
  canExtend, cleanName, countFlags, dueAt, formatClock, formatDuration, formatLength, isOverdue, noneLeft, wasReturnedLate,
} from "./loan.ts";
import type { Checkout, Item } from "./types.ts";

const at = (time: string) => new Date(`2026-12-16T${time}`);

function checkout(changes: Partial<Checkout> = {}): Checkout {
  return {
    id: "c1", itemId: "caliper", itemName: "Caliper", personName: "Sam Lee",
    checkedOutAt: at("15:00:00"), extended: false, returnedAt: null, ...changes,
  };
}

function item(changes: Partial<Item> = {}): Item {
  return {
    id: "ladders", name: "Ladders", category: "Pit & storage", notes: "", needsCheck: "",
    quantity: 7, canCheckOut: true, out: 0, ...changes,
  };
}

describe("the 1-hour timer", () => {
  it("is due one hour after checkout", () => {
    expect(dueAt(checkout())).toEqual(at("16:00:00"));
  });

  it("is due two hours after checkout once extended", () => {
    expect(dueAt(checkout({ extended: true }))).toEqual(at("17:00:00"));
  });
});

describe("an item with its own times", () => {
  const drill = { loanMinutes: 30, extendMinutes: 15 };

  it("uses them instead of the hour", () => {
    expect(dueAt(checkout(drill))).toEqual(at("15:30:00"));
    expect(dueAt(checkout({ ...drill, extended: true }))).toEqual(at("15:45:00"));
  });

  it("can't be extended when the extension is 0", () => {
    expect(canExtend(checkout({ extendMinutes: 0 }), at("15:10:00"))).toBe(false);
  });

  it.each([[45, "45 min"], [60, "1 hour"], [90, "1 h 30 min"], [120, "2 hours"]])("shows %i as %s", (minutes, text) => {
    expect(formatLength(minutes)).toBe(text);
  });
});

describe("flagging", () => {
  it("doesn't flag at exactly the due time, but does one second later", () => {
    expect(isOverdue(checkout(), at("16:00:00"))).toBe(false);
    expect(isOverdue(checkout(), at("16:00:01"))).toBe(true);
  });

  it("gives an extended checkout until the second hour", () => {
    expect(isOverdue(checkout({ extended: true }), at("16:30:00"))).toBe(false);
    expect(isOverdue(checkout({ extended: true }), at("17:00:01"))).toBe(true);
  });

  it("stops being overdue once returned, but is remembered as late", () => {
    const late = checkout({ returnedAt: at("16:20:00") });
    expect(isOverdue(late, at("18:00:00"))).toBe(false);
    expect(wasReturnedLate(late)).toBe(true);
  });

  it("doesn't count an on-time return as late", () => {
    expect(wasReturnedLate(checkout({ returnedAt: at("15:59:00") }))).toBe(false);
  });
});

describe("extending", () => {
  it("is allowed before the first hour is up", () => {
    expect(canExtend(checkout(), at("15:59:59"))).toBe(true);
  });

  it.each([
    ["already extended", checkout({ extended: true }), at("15:30:00")],
    ["already overdue", checkout(), at("16:00:01")],
    ["already returned", checkout({ returnedAt: at("15:10:00") }), at("15:30:00")],
  ])("is refused when %s", (_why, c, now) => {
    expect(canExtend(c, now)).toBe(false);
  });
});

describe("stock", () => {
  it("runs out when every counted one is out", () => {
    expect(noneLeft(item({ out: 6 }))).toBe(false);
    expect(noneLeft(item({ out: 7 }))).toBe(true);
  });

  it("never runs out when the item hasn't been counted", () => {
    expect(noneLeft(item({ quantity: null, out: 50 }))).toBe(false);
  });
});

describe("names", () => {
  it("tidies up spaces", () => {
    expect(cleanName("  Sam   Lee ")).toBe("Sam Lee");
  });

  it("accepts letters from any alphabet", () => {
    expect(cleanName("José")).toBe("José");
    expect(cleanName("דנה")).toBe("דנה");
  });

  it.each(["", "   ", "A", "12345", "😀😀", "x".repeat(61)])("refuses %j", (typed) => {
    expect(cleanName(typed)).toBeNull();
  });

  it("counts flags for the same person typed two ways", () => {
    const flags = countFlags([
      checkout({ personName: "Ana" }), checkout({ personName: "Sam Lee" }), checkout({ personName: "sam  lee" }),
    ]);
    expect(flags).toEqual([{ personName: "Sam Lee", flags: 2 }, { personName: "Ana", flags: 1 }]);
  });
});

describe("showing time", () => {
  it.each([[59_000, "0:59"], [3_599_000, "59:59"], [3_600_000, "1:00:00"], [-61_000, "1:01"]])(
    "shows %i ms as %s", (ms, text) => expect(formatClock(ms)).toBe(text),
  );

  it.each([[30_000, "under a minute"], [720_000, "12 min"], [7_500_000, "2 h 5 min"], [259_200_000, "3 days"]])(
    "reports %i ms as %s", (ms, text) => expect(formatDuration(ms)).toBe(text),
  );
});
