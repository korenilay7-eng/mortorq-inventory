import { useState, type ChangeEvent, type FormEvent } from "react";
import { addItem, changeItem, removeItem } from "../items.ts";
import { extendMinutes, loanMinutes, MAX_MINUTES } from "../loan.ts";
import { shrinkPhoto } from "../photo.ts";
import type { Item } from "../types.ts";
import { ItemPhoto } from "./ItemPhoto.tsx";
import { Picker } from "./Picker.tsx";

interface Props {
  /** The item to change. Left out when adding a new one. */
  item?: Item;
  items: Item[];
  onDone: (message: string) => void;
  onClose: () => void;
}

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

/** Reads a typed whole number. Returns null if it's blank, not whole, or out of range. */
function wholeNumber(typed: string, min: number, max = Infinity): number | null {
  const number = Number(typed);
  return typed.trim() !== "" && Number.isInteger(number) && number >= min && number <= max ? number : null;
}

export function ItemForm({ item, items, onDone, onClose }: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [count, setCount] = useState(String(item?.quantity ?? ""));
  const [loan, setLoan] = useState(String(loanMinutes(item ?? {})));
  const [extra, setExtra] = useState(String(extendMinutes(item ?? {})));
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [canCheckOut, setCanCheckOut] = useState(item?.canCheckOut ?? true);
  const [photo, setPhoto] = useState(item?.photo ?? "");
  const [photoError, setPhotoError] = useState("");
  const [shrinking, setShrinking] = useState(false);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const categories = [...new Set(items.map((other) => other.category))].sort();
  const newName = tidy(name);
  const quantity = wholeNumber(count, 0);
  const loanTime = wholeNumber(loan, 1, MAX_MINUTES);
  const extraTime = wholeNumber(extra, 0, MAX_MINUTES);
  const sameName = items.find((other) => other.id !== item?.id && other.name.toLowerCase() === newName.toLowerCase());

  let nameError = "";
  if (!newName) nameError = "Type the item's name.";
  // While it saves, a new item is already in the list, so it would match itself.
  else if (sameName && !saving) nameError = `${sameName.name} is already in the inventory.`;
  const categoryError = category ? "" : "Pick a category.";
  const countError = count.trim() === "" || quantity !== null ? "" : "Type a whole number, or leave it blank.";
  const loanError = loanTime === null ? `Type a whole number from 1 to ${MAX_MINUTES} (1 week).` : "";
  const extraError = extraTime === null ? `Type a whole number from 0 to ${MAX_MINUTES} (1 week).` : "";

  async function handlePhoto({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0];
    target.value = ""; // so picking the same photo again still counts as a change
    if (!file) return;
    setPhotoError("");
    setShrinking(true);
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      setPhotoError("That file didn't open. Try a JPG or PNG.");
    } finally {
      setShrinking(false);
    }
  }

  async function save(change: Promise<void>, done: string, failed: string) {
    setSaveError("");
    setSaving(true);
    try {
      await change;
      onDone(done);
    } catch {
      setSaveError(failed);
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (saving || shrinking || nameError || categoryError || countError || loanTime === null || extraTime === null) return;
    const settings = {
      name: newName, category, quantity, notes: tidy(notes), canCheckOut, photo,
      loanMinutes: loanTime, extendMinutes: extraTime,
    };
    save(
      item ? changeItem(item.id, settings) : addItem(settings),
      `${newName} ${item ? "saved" : "added"}.`,
      `${newName} didn't save. Check your connection and try again.`,
    );
  }

  const numberBox = (
    id: string, label: string, value: string, onChange: (value: string) => void, error: string, hint: string,
  ) => (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type="number" min={0} inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={hint} aria-invalid={tried && error !== ""} aria-describedby={`${id}-error`}
      />
      <p className="error" id={`${id}-error`}>{tried && error}</p>
    </>
  );

  return (
    <section className="report">
      <h2>{item ? `Change ${item.name}` : "Add an item"}</h2>
      <form className="item-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="item-name">Name</label>
        <input
          id="item-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
          aria-invalid={tried && nameError !== ""} aria-describedby="item-name-error"
        />
        <p className="error" id="item-name-error">{tried && nameError}</p>

        <label htmlFor="item-category">Category</label>
        <Picker
          id="item-category" value={category} onChange={setCategory} placeholder="Pick a category"
          invalid={tried && categoryError !== ""} describedBy="item-category-error"
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <p className="error" id="item-category-error">{tried && categoryError}</p>

        {numberBox("item-count", "How many do we have?", count, setCount, countError, "Blank if nobody has counted")}
        {numberBox("item-loan", "Checkout time (minutes)", loan, setLoan, loanError, "60 is 1 hour")}
        {numberBox("item-extra", "Extension (minutes, 0 for none)", extra, setExtra, extraError, "60 is 1 hour")}

        <label htmlFor="item-notes">Notes (optional)</label>
        <input
          id="item-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200}
          placeholder="Size, where it's kept"
        />

        <span className="label">Photo (optional)</span>
        <div className="photo-row">
          <ItemPhoto itemId={item?.id ?? ""} photo={photo} />
          <label className="file">
            {photo ? "Change photo" : "Add photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} aria-describedby="item-photo-error" />
          </label>
          {photo && <button type="button" onClick={() => setPhoto("")}>Remove photo</button>}
        </div>
        <p className="error" id="item-photo-error">{photoError}</p>

        <label className="check">
          <input type="checkbox" checked={canCheckOut} onChange={(e) => setCanCheckOut(e.target.checked)} />
          People can check this out
        </label>

        <div className="form-buttons">
          <button className="primary" type="submit" disabled={saving || shrinking}>{item ? "Save" : "Add item"}</button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
        {saveError && <p className="error" role="alert">{saveError}</p>}
      </form>

      {item && (
        <div className="remove-item">
          {item.out > 0 ? (
            <p>You can remove this once it's returned. {item.out} out right now.</p>
          ) : removing ? (
            <>
              <p>Remove {item.name} for everyone? This can't be undone.</p>
              <button
                className="danger" disabled={saving}
                onClick={() => save(removeItem(item.id), `${item.name} removed.`, `${item.name} wasn't removed. Someone may have just checked it out.`)}
              >
                Yes, remove it
              </button>
              <button onClick={() => setRemoving(false)}>Keep it</button>
            </>
          ) : (
            <button className="danger" onClick={() => setRemoving(true)}>Remove item</button>
          )}
        </div>
      )}
    </section>
  );
}
