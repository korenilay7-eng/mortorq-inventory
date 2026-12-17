import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { clearFlags, watchReturned, watchUnreturned } from "../checkouts.ts";
import type { Checkout } from "../types.ts";
import { Reports } from "./Reports.tsx";

vi.mock("../checkouts.ts", () => ({
  clearFlags: vi.fn(), giveBack: vi.fn(), watchReturned: vi.fn(), watchUnreturned: vi.fn(),
}));

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000);
const late = (id: string, personName: string, changes = {}): Checkout => ({
  id, itemId: "caliper", itemName: "Caliper", personName, checkedOutAt: hoursAgo(5), extended: false,
  returnedAt: hoursAgo(1), ...changes,
});

let sendReturned: (checkouts: Checkout[]) => void;
function show(returned: Checkout[], unreturned: Checkout[] = []) {
  vi.mocked(watchUnreturned).mockImplementation((onChange) => { onChange(unreturned); return () => {}; });
  vi.mocked(watchReturned).mockImplementation((onChange) => { sendReturned = onChange; onChange(returned); return () => {}; });
  render(<Reports />);
}
const flags = () => screen.getByRole("heading", { name: "Flags by person" }).closest("section")!;
const press = (name: string) => userEvent.click(within(flags()).getByRole("button", { name }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(clearFlags).mockResolvedValue(undefined);
});

it("clears one person's late returns, after asking", async () => {
  const sam = [late("a", "Sam Lee"), late("b", "sam  lee")];
  show([...sam, late("c", "Ana")]);
  await press("Clear Sam Lee's flags");
  expect(clearFlags).not.toHaveBeenCalled();
  await press("Yes, clear");
  expect(clearFlags).toHaveBeenCalledExactlyOnceWith(sam);
});

it("starts a new season by clearing everyone", async () => {
  const everyone = [late("a", "Sam Lee"), late("c", "Ana")];
  show(everyone);
  await press("Start a new season");
  await press("Yes, clear");
  expect(clearFlags).toHaveBeenCalledExactlyOnceWith(everyone);
});

it("does nothing if you change your mind", async () => {
  show([late("a", "Sam Lee")]);
  await press("Start a new season");
  await press("Keep");
  expect(clearFlags).not.toHaveBeenCalled();
});

it("stops counting a flag once it's cleared", () => {
  show([late("a", "Sam Lee")]);
  act(() => sendReturned([late("a", "Sam Lee", { flagCleared: true })]));
  expect(screen.queryByText("Flags by person")).not.toBeInTheDocument();
  expect(screen.getByText("Returned late (0)")).toBeInTheDocument();
});

it("can't clear something that's still out", () => {
  show([], [late("a", "Sam Lee", { returnedAt: null })]);
  expect(within(flags()).getByText("Sam Lee")).toBeInTheDocument();
  expect(within(flags()).queryByRole("button")).not.toBeInTheDocument();
});

it("says so when clearing fails", async () => {
  vi.mocked(clearFlags).mockRejectedValue(new Error("offline"));
  show([late("a", "Sam Lee")]);
  await press("Start a new season");
  await press("Yes, clear");
  expect(await screen.findByRole("alert")).toHaveTextContent("weren't cleared");
});
