import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { Item } from "../types.ts";
import { CheckOutForm } from "./CheckOutForm.tsx";

const item = (id: string, name: string, changes: Partial<Item> = {}): Item => ({
  id, name, category: "Tools", notes: "", needsCheck: "", quantity: null, canCheckOut: true, out: 0, ...changes,
});

const caliper = item("caliper", "Caliper");
const items = [
  caliper,
  item("lights", "Lights", { quantity: 2, out: 2 }),
  item("mural", "Memorial mural", { canCheckOut: false }),
];

function show(startingItemId = "") {
  const onCheckOut = vi.fn();
  render(<CheckOutForm items={items} startingItemId={startingItemId} onCheckOut={onCheckOut} />);
  return { onCheckOut, submit: () => userEvent.click(screen.getByRole("button", { name: /Check out for/ })) };
}

beforeEach(() => localStorage.clear());

it("checks out the chosen item under the typed name", async () => {
  const { onCheckOut, submit } = show();
  await userEvent.type(screen.getByLabelText("Your name"), "  Sam  Lee ");
  await userEvent.click(screen.getByRole("combobox", { name: "Item" }));
  await userEvent.click(screen.getByRole("option", { name: "Caliper" }));
  await submit();
  expect(onCheckOut).toHaveBeenCalledWith(caliper, "Sam Lee");
});

it("says what's missing instead of checking out", async () => {
  const { onCheckOut, submit } = show();
  await submit();
  expect(screen.getByText("Type your first and last name.")).toBeInTheDocument();
  expect(screen.getByText("Pick an item.")).toBeInTheDocument();
  expect(onCheckOut).not.toHaveBeenCalled();
});

it("won't let you pick an item that's all out", async () => {
  show();
  await userEvent.click(screen.getByRole("combobox", { name: "Item" }));
  expect(screen.getByRole("option", { name: "Lights (all out)" })).toHaveAttribute("aria-disabled", "true");
});

it("refuses an item that's all out even when a link picked it", async () => {
  const { onCheckOut, submit } = show("lights");
  await userEvent.type(screen.getByLabelText("Your name"), "Sam Lee");
  await submit();
  expect(onCheckOut).not.toHaveBeenCalled();
});

it("leaves out things that aren't for checkout", async () => {
  show();
  await userEvent.click(screen.getByRole("combobox", { name: "Item" }));
  expect(screen.queryByRole("option", { name: "Memorial mural" })).not.toBeInTheDocument();
});
