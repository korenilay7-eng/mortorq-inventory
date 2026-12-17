import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ItemPhoto } from "./ItemPhoto.tsx";

export interface PickerOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
  /** Shows that item's photo next to the option. */
  photoOf?: string;
}

interface Props {
  id: string;
  options: PickerOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  invalid?: boolean;
  describedBy?: string;
}

// Only the first options take turns coming in. The rest are below the fold anyway.
const STAGGERED = 14;

/**
 * A dropdown whose options slide in one after another. A normal <select> can't do that,
 * because the phone or browser draws its list. This follows the "select-only combobox"
 * pattern, so screen readers and the keyboard treat it like a normal dropdown:
 * arrows, Home, End, Enter, Escape and typing the first letters all work.
 */
export function Picker({ id, options, value, onChange, placeholder, invalid = false, describedBy }: Props) {
  const listId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [upward, setUpward] = useState(false);
  const [room, setRoom] = useState(384);
  const [active, setActive] = useState(-1);
  const typed = useRef({ text: "", at: 0 });

  const selected = options.find((option) => option.value === value);
  const enabled = (index: number) => index >= 0 && index < options.length && !options[index].disabled;
  const optionId = (index: number) => `${listId}-${index}`;

  function show() {
    // Open toward whichever side has more room, and never past the screen's edge
    // or under the bar of links at the bottom of a phone.
    const box = button.current!.getBoundingClientRect();
    const bar = document.querySelector(".top nav");
    const barHeight = bar && getComputedStyle(bar).position === "fixed" ? bar.getBoundingClientRect().height : 0;
    const below = window.innerHeight - barHeight - box.bottom - 12;
    const above = box.top - 12;
    const up = below < 280 && above > below;
    setUpward(up);
    setRoom(Math.max(140, Math.min(384, up ? above : below)));
    const current = options.findIndex((option) => option.value === value);
    setActive(current >= 0 ? current : options.findIndex((_, index) => enabled(index)));
    setOpen(true);
  }

  function choose(index: number) {
    if (!enabled(index)) return;
    onChange(options[index].value);
    setOpen(false);
  }

  /** The next option you can pick, going `step` at a time from `from`. */
  function next(from: number, step: number) {
    for (let index = from + step; index >= 0 && index < options.length; index += step) {
      if (enabled(index)) return index;
    }
    return from;
  }

  function jumpTo(letter: string) {
    const now = Date.now();
    const text = now - typed.current.at < 700 ? typed.current.text + letter : letter;
    typed.current = { text, at: now };
    const start = open ? active : options.findIndex((option) => option.value === value);
    const order = [...options.keys()].map((n) => (start + 1 + n) % options.length);
    const found = order.find((index) => enabled(index) && options[index].label.toLowerCase().startsWith(text));
    if (found === undefined) return;
    if (open) setActive(found);
    else onChange(options[found].value);
  }

  function handleKey(event: KeyboardEvent) {
    const { key } = event;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        show();
      } else if (key.length === 1) jumpTo(key.toLowerCase());
      return;
    }
    const moves: Record<string, () => number> = {
      ArrowDown: () => next(active, 1),
      ArrowUp: () => next(active, -1),
      Home: () => next(-1, 1),
      End: () => next(options.length, -1),
      PageDown: () => next(Math.min(active + 9, options.length), -1),
      PageUp: () => next(Math.max(active - 9, -1), 1),
    };
    if (moves[key]) {
      event.preventDefault();
      setActive(moves[key]());
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      choose(active);
    } else if (key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (key === "Tab") {
      setOpen(false);
    } else if (key.length === 1) jumpTo(key.toLowerCase());
  }

  // Keep the highlighted option in view while moving with the keyboard. Only the list
  // scrolls: scrollIntoView would also move the whole page.
  useEffect(() => {
    const option = document.getElementById(optionId(active));
    const box = list.current;
    if (!open || !option || !box) return;
    if (option.offsetTop < box.scrollTop) box.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = option.offsetTop + option.offsetHeight - box.clientHeight;
    }
  }, [open, active]);

  // Options are drawn in their groups, each group named by its heading, like <optgroup>.
  const groups: { name?: string; indexes: number[] }[] = [];
  options.forEach((option, index) => {
    const last = groups.at(-1);
    if (last && last.name === option.group) last.indexes.push(index);
    else groups.push({ name: option.group, indexes: [index] });
  });

  const optionView = (index: number) => {
    const option = options[index];
    return (
      <div
        key={option.value} id={optionId(index)} role="option"
        aria-selected={option.value === value} aria-disabled={option.disabled || undefined}
        className={`picker-option${index === active ? " picker-option--active" : ""}`}
        style={{ "--order": Math.min(index, STAGGERED) } as CSSProperties}
        onClick={() => choose(index)} onMouseMove={() => !option.disabled && setActive(index)}
      >
        {option.photoOf && <ItemPhoto itemId={option.photoOf} />}
        <span>{option.label}</span>
      </div>
    );
  };

  return (
    <div className={`picker${open ? " picker--open" : ""}${upward ? " picker--up" : ""}`}>
      <button
        ref={button} id={id} type="button" role="combobox" className="picker-button"
        aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-invalid={invalid} aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={handleKey} onBlur={() => setOpen(false)}
      >
        {selected?.photoOf && <ItemPhoto itemId={selected.photoOf} />}
        <span className={selected ? "" : "picker-placeholder"}>{selected?.label ?? placeholder}</span>
      </button>
      {open && (
        // Pressing on the list mustn't take focus from the button, or the list would close.
        <div
          ref={list} id={listId} role="listbox" className="picker-list" style={{ maxHeight: room }}
          onMouseDown={(event) => event.preventDefault()}>
          {groups.map((group) =>
            group.name ? (
              <div key={group.name} role="group" aria-labelledby={`${listId}-${group.indexes[0]}-group`}>
                <div id={`${listId}-${group.indexes[0]}-group`} className="picker-group">{group.name}</div>
                {group.indexes.map(optionView)}
              </div>
            ) : (
              group.indexes.map(optionView)
            ),
          )}
        </div>
      )}
    </div>
  );
}
