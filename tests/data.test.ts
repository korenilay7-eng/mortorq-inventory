import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import items from "../data/inventory.json";

it("has all 150 items, each with its own ID", () => {
  expect(items).toHaveLength(150);
  expect(new Set(items.map((item) => item.id)).size).toBe(150);
});

it("has a photo for every item", () => {
  const missing = items.filter((item) => !existsSync(`public/items/${item.id}.webp`)).map((item) => item.name);
  expect(missing).toEqual([]);
});
