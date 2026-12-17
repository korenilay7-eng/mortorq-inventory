import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import { Picker, type PickerOption } from "./Picker.tsx";

const options: PickerOption[] = [
  { value: "caliper", label: "Caliper", group: "Tools" },
  { value: "drill", label: "Drill", group: "Tools" },
  { value: "lights", label: "Lights (all out)", group: "Tools", disabled: true },
  { value: "wire", label: "Wire", group: "Electrical" },
];

function Shown() {
  const [value, setValue] = useState("");
  return (
    <>
      <label htmlFor="thing">Item</label>
      <Picker id="thing" options={options} value={value} onChange={setValue} placeholder="Pick an item" />
      <button>Somewhere else</button>
    </>
  );
}

const box = () => screen.getByRole("combobox", { name: "Item" });

it("opens on a click and picks the option you click", async () => {
  render(<Shown />);
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  await userEvent.click(box());
  expect(box()).toHaveAttribute("aria-expanded", "true");
  await userEvent.click(screen.getByRole("option", { name: "Drill" }));
  expect(box()).toHaveTextContent("Drill");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

it("shows the options in their named groups", async () => {
  render(<Shown />);
  await userEvent.click(box());
  expect(screen.getByRole("group", { name: "Tools" })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Electrical" })).toBeInTheDocument();
});

it("works from the keyboard and skips options you can't pick", async () => {
  render(<Shown />);
  box().focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(box()).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Caliper" }).id);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(box()).toHaveTextContent("Wire");
  await userEvent.keyboard("{ArrowDown}{Escape}");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  expect(box()).toHaveTextContent("Wire");
});

it("jumps to an option when you type its first letters", async () => {
  render(<Shown />);
  box().focus();
  await userEvent.keyboard("d");
  expect(box()).toHaveTextContent("Drill");
});

it("won't pick an option that's all out", async () => {
  render(<Shown />);
  await userEvent.click(box());
  const lights = screen.getByRole("option", { name: "Lights (all out)" });
  expect(lights).toHaveAttribute("aria-disabled", "true");
  await userEvent.click(lights);
  expect(box()).toHaveTextContent("Pick an item");
});

it("closes when you move somewhere else", async () => {
  render(<Shown />);
  await userEvent.click(box());
  await userEvent.click(screen.getByRole("button", { name: "Somewhere else" }));
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});
