import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { watchCheckout } from "../checkouts.ts";
import type { Checkout } from "../types.ts";
import { TimerCard } from "./TimerCard.tsx";

// Stands in for the database, so these tests need no network.
vi.mock("../checkouts.ts", () => ({ watchCheckout: vi.fn(), extend: vi.fn(), giveBack: vi.fn() }));

const MINUTE = 60_000;

function show(startedMinutesAgo: number, changes: Partial<Checkout> = {}, waiting = false) {
  const checkout: Checkout = {
    id: "c1", itemId: "caliper", itemName: "Caliper", personName: "Sam Lee",
    checkedOutAt: new Date(Date.now() - startedMinutesAgo * MINUTE), extended: false, returnedAt: null, ...changes,
  };
  vi.mocked(watchCheckout).mockImplementation((_id, onChange) => {
    onChange(checkout, waiting);
    return () => {};
  });
  const onFinished = vi.fn();
  render(<TimerCard checkoutId="c1" onFinished={onFinished} />);
  return onFinished;
}

it("counts down and offers more time", () => {
  show(10);
  expect(screen.getByRole("timer")).toHaveTextContent(/^(50:00|49:59)$/);
  expect(screen.getByRole("button", { name: "Add 1 hour" })).toBeInTheDocument();
});

it("offers more time only once", () => {
  show(10, { extended: true });
  expect(screen.queryByRole("button", { name: "Add 1 hour" })).not.toBeInTheDocument();
});

it("uses the item's own times", () => {
  show(10, { loanMinutes: 30, extendMinutes: 15 });
  expect(screen.getByRole("timer")).toHaveTextContent(/^(20:00|19:59)$/);
  expect(screen.getByRole("button", { name: "Add 15 min" })).toBeInTheDocument();
});

it("flags you when time runs out, and it's too late for more time", () => {
  show(65);
  expect(screen.getByRole("timer")).toHaveTextContent(/^Late 5:0/);
  expect(screen.getByText(/Your name is flagged/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Add 1 hour" })).not.toBeInTheDocument();
});

it("says when a return is waiting for wifi", () => {
  const onFinished = show(10, { returnedAt: new Date() }, true);
  expect(screen.getByText(/will send when you're back online/)).toBeInTheDocument();
  expect(onFinished).not.toHaveBeenCalled();
});

it("finishes once the return reaches the database", () => {
  const onFinished = show(10, { returnedAt: new Date() });
  expect(onFinished).toHaveBeenCalledWith("Caliper returned. Thanks!");
});
