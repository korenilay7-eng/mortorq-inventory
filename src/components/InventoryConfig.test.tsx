import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addItem, changeItem, removeItem } from "../items.ts";
import { shrinkPhoto } from "../photo.ts";
import type { Item } from "../types.ts";
import { InventoryConfig } from "./InventoryConfig.tsx";

vi.mock("../items.ts", () => ({ addItem: vi.fn(), changeItem: vi.fn(), removeItem: vi.fn() }));
// The fake browser these tests run in can't open pictures.
vi.mock("../photo.ts", () => ({ shrinkPhoto: vi.fn() }));

const item = (id: string, name: string, changes: Partial<Item> = {}): Item => ({
  id, name, category: "Tools", notes: "", needsCheck: "", quantity: null, canCheckOut: true, out: 0, ...changes,
});
const items = [item("caliper", "Caliper"), item("drills", "Drills", { out: 1, loanMinutes: 90, extendMinutes: 0 })];

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
async function type(label: string, text: string) {
  await userEvent.clear(screen.getByLabelText(label));
  await userEvent.type(screen.getByLabelText(label), text);
}
async function pickTools() {
  await userEvent.click(screen.getByRole("combobox", { name: "Category" }));
  await userEvent.click(screen.getByRole("option", { name: "Tools" }));
}

beforeEach(() => {
  for (const save of [addItem, changeItem, removeItem]) vi.mocked(save).mockReset().mockResolvedValue(undefined);
  window.scrollTo = vi.fn();
  render(<InventoryConfig items={items} />);
});

it("shows how long each item can be borrowed", () => {
  expect(screen.getByText("1 hour, plus 1 hour")).toBeInTheDocument();
  expect(screen.getByText("1 h 30 min, no extension")).toBeInTheDocument();
});

describe("adding", () => {
  beforeEach(() => press("Add an item"));

  it("saves the item and goes back to the list", async () => {
    await type("Name", "  Heat   gun ");
    await pickTools();
    await type("How many do we have?", "2");
    await type("Checkout time (minutes)", "30");
    await type("Extension (minutes, 0 for none)", "15");
    await press("Add item");
    expect(addItem).toHaveBeenCalledExactlyOnceWith({
      name: "Heat gun", category: "Tools", quantity: 2, notes: "", canCheckOut: true, photo: "",
      loanMinutes: 30, extendMinutes: 15,
    });
    expect(screen.getByRole("status")).toHaveTextContent("Heat gun added.");
  });

  it("starts at the usual hour, with a blank count meaning not counted", async () => {
    await type("Name", "Trophy");
    await pickTools();
    await userEvent.click(screen.getByLabelText("People can check this out"));
    await press("Add item");
    expect(addItem).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: null, canCheckOut: false, loanMinutes: 60, extendMinutes: 60 }),
    );
  });

  it("says what's missing instead of saving", async () => {
    await press("Add item");
    expect(screen.getByText("Type the item's name.")).toBeInTheDocument();
    expect(screen.getByText("Pick a category.")).toBeInTheDocument();
    expect(addItem).not.toHaveBeenCalled();
  });

  it.each([
    ["How many do we have?", "-1"], ["How many do we have?", "1.5"],
    ["Checkout time (minutes)", "0"], ["Checkout time (minutes)", "10081"], ["Extension (minutes, 0 for none)", "-5"],
  ])("refuses a bad number: %s %s", async (label, number) => {
    await type("Name", "Heat gun");
    await pickTools();
    await type(label, number);
    await press("Add item");
    expect(screen.getByLabelText(label)).toBeInvalid();
    expect(addItem).not.toHaveBeenCalled();
  });

  it("won't add something we already have", async () => {
    await type("Name", "caliper ");
    await pickTools();
    await press("Add item");
    expect(screen.getByText("Caliper is already in the inventory.")).toBeInTheDocument();
    expect(addItem).not.toHaveBeenCalled();
  });

  it("saves the photo you picked", async () => {
    vi.mocked(shrinkPhoto).mockResolvedValue("data:image/jpeg;base64,small");
    await type("Name", "Heat gun");
    await pickTools();
    await userEvent.upload(screen.getByLabelText("Add photo"), new File(["x"], "gun.jpg", { type: "image/jpeg" }));
    await press("Add item");
    expect(addItem).toHaveBeenCalledWith(expect.objectContaining({ photo: "data:image/jpeg;base64,small" }));
  });

  it("says so when a photo won't open", async () => {
    vi.mocked(shrinkPhoto).mockRejectedValue(new Error("not a picture"));
    await userEvent.upload(screen.getByLabelText("Add photo"), new File(["x"], "gun.jpg", { type: "image/jpeg" }));
    expect(screen.getByText("That file didn't open. Try a JPG or PNG.")).toBeInTheDocument();
  });

  it("keeps what you typed when saving fails", async () => {
    vi.mocked(addItem).mockRejectedValue(new Error("refused"));
    await type("Name", "Heat gun");
    await pickTools();
    await press("Add item");
    expect(screen.getByRole("alert")).toHaveTextContent("Heat gun didn't save.");
    expect(screen.getByLabelText("Name")).toHaveValue("Heat gun");
  });
});

describe("changing and removing", () => {
  it("saves a new checkout time and leaves the rest alone", async () => {
    await press("Edit Caliper");
    await type("Checkout time (minutes)", "120");
    await press("Save");
    expect(changeItem).toHaveBeenCalledWith("caliper", expect.objectContaining({
      name: "Caliper", category: "Tools", quantity: null, loanMinutes: 120, extendMinutes: 60,
    }));
  });

  it("asks before removing", async () => {
    await press("Edit Caliper");
    await press("Remove item");
    expect(removeItem).not.toHaveBeenCalled();
    await press("Yes, remove it");
    expect(removeItem).toHaveBeenCalledWith("caliper");
  });

  it("won't remove something that's out", async () => {
    await press("Edit Drills");
    expect(screen.getByText(/You can remove this once it's returned/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove item" })).not.toBeInTheDocument();
  });
});
