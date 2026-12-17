import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { addItem } from "../items.ts";
import { shrinkPhoto } from "../photo.ts";
import type { Item } from "../types.ts";
import { AddItem } from "./AddItem.tsx";

vi.mock("../items.ts", () => ({ addItem: vi.fn() }));
// The fake browser these tests run in can't open pictures.
vi.mock("../photo.ts", () => ({ shrinkPhoto: vi.fn() }));
const save = vi.mocked(addItem);

const caliper: Item = {
  id: "caliper", name: "Caliper", category: "Tools", notes: "", needsCheck: "", quantity: null, canCheckOut: true, out: 0,
};

const type = (label: string, text: string) => userEvent.type(screen.getByLabelText(label), text);
const submit = () => userEvent.click(screen.getByRole("button", { name: "Add item" }));
async function pickTools() {
  await userEvent.click(screen.getByRole("combobox", { name: "Category" }));
  await userEvent.click(screen.getByRole("option", { name: "Tools" }));
}

beforeEach(() => {
  save.mockReset().mockResolvedValue(undefined);
  render(<AddItem items={[caliper]} />);
});

it("adds the item and clears the form for the next one", async () => {
  await type("Name", "  Heat   gun ");
  await pickTools();
  await type("How many do we have?", "2");
  await type("Notes (optional)", "Red toolbox");
  await submit();
  expect(save).toHaveBeenCalledExactlyOnceWith({
    name: "Heat gun", category: "Tools", quantity: 2, notes: "Red toolbox", canCheckOut: true,
  });
  expect(screen.getByRole("status")).toHaveTextContent("Heat gun added.");
  expect(screen.getByLabelText("Name")).toHaveValue("");
});

it("saves a blank count as not counted, and something that stays put", async () => {
  await type("Name", "Trophy");
  await pickTools();
  await userEvent.click(screen.getByLabelText("People can check this out"));
  await submit();
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ quantity: null, canCheckOut: false }));
});

it("saves the photo you picked, and only that one", async () => {
  vi.mocked(shrinkPhoto).mockResolvedValue("data:image/jpeg;base64,small");
  await type("Name", "Heat gun");
  await pickTools();
  await userEvent.upload(screen.getByLabelText("Add photo"), new File(["x"], "gun.jpg", { type: "image/jpeg" }));
  expect(screen.getByAltText("The photo you picked")).toBeInTheDocument();
  await submit();
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ photo: "data:image/jpeg;base64,small" }));
  expect(screen.getByAltText("No photo yet")).toBeInTheDocument();
});

it("says so when a photo won't open", async () => {
  vi.mocked(shrinkPhoto).mockRejectedValue(new Error("not a picture"));
  await userEvent.upload(screen.getByLabelText("Add photo"), new File(["x"], "gun.jpg", { type: "image/jpeg" }));
  expect(screen.getByText("That file didn't open. Try a JPG or PNG.")).toBeInTheDocument();
});

it("says what's missing instead of saving", async () => {
  await submit();
  expect(screen.getByText("Type the item's name.")).toBeInTheDocument();
  expect(screen.getByText("Pick a category.")).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

it.each(["-1", "1.5"])("refuses %s as a count", async (count) => {
  await type("Name", "Heat gun");
  await pickTools();
  await type("How many do we have?", count);
  await submit();
  expect(screen.getByText("Type a whole number, or leave it blank.")).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

it("won't add something we already have", async () => {
  await type("Name", "caliper ");
  await pickTools();
  await submit();
  expect(screen.getByText(/Caliper is already in the inventory/)).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

it("keeps what you typed when saving fails", async () => {
  save.mockRejectedValue(new Error("refused"));
  await type("Name", "Heat gun");
  await pickTools();
  await submit();
  expect(screen.getByRole("alert")).toHaveTextContent("Heat gun didn't save.");
  expect(screen.getByLabelText("Name")).toHaveValue("Heat gun");
});
