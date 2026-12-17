import { useState, type ChangeEvent, type FormEvent } from "react";
import { addItem } from "../items.ts";
import { shrinkPhoto } from "../photo.ts";
import type { Item } from "../types.ts";
import { Picker } from "./Picker.tsx";

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

/** Where admins add something new to the inventory. */
export function AddItem({ items }: { items: Item[] }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [count, setCount] = useState("");
  const [notes, setNotes] = useState("");
  const [canCheckOut, setCanCheckOut] = useState(true);
  const [photo, setPhoto] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [shrinking, setShrinking] = useState(false);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const categories = [...new Set(items.map((item) => item.category))].sort();
  const newName = tidy(name);
  const quantity = count.trim() === "" ? null : Number(count);
  const sameName = items.find((item) => item.name.toLowerCase() === newName.toLowerCase());

  let nameError = "";
  if (!newName) nameError = "Type the item's name.";
  // While it saves, the new item is already in the list, so it would match itself.
  else if (sameName && !saving) nameError = `${sameName.name} is already in the inventory. Change how many on the Counts tab.`;
  const categoryError = category ? "" : "Pick a category.";
  const countError = quantity === null || (Number.isInteger(quantity) && quantity >= 0)
    ? "" : "Type a whole number, or leave it blank.";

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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    setMessage("");
    setSaveError("");
    if (saving || shrinking || nameError || categoryError || countError) return;
    setSaving(true);
    try {
      await addItem({ name: newName, category, quantity, notes: tidy(notes), canCheckOut, ...(photo && { photo }) });
      setMessage(`${newName} added.`);
      // The category stays, because new things often come in a batch of the same kind.
      setName("");
      setCount("");
      setNotes("");
      setPhoto("");
      setPhotoError("");
      setCanCheckOut(true);
      setTried(false);
    } catch {
      setSaveError(`${newName} didn't save. Check your connection and try again.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="report">
      <h2>Add an item</h2>
      <p>It shows up for everyone right away.</p>
      <p role="status" className="message">{message}</p>
      <form className="add-item" onSubmit={handleSubmit} noValidate>
        <label htmlFor="new-name">Name</label>
        <input
          id="new-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
          aria-invalid={tried && nameError !== ""} aria-describedby="new-name-error"
        />
        <p className="error" id="new-name-error">{tried && nameError}</p>

        <label htmlFor="new-category">Category</label>
        <Picker
          id="new-category" value={category} onChange={setCategory} placeholder="Pick a category"
          invalid={tried && categoryError !== ""} describedBy="new-category-error"
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <p className="error" id="new-category-error">{tried && categoryError}</p>

        <label htmlFor="new-count">How many do we have?</label>
        <input
          id="new-count" type="number" min={0} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)}
          placeholder="Blank if nobody has counted" aria-invalid={tried && countError !== ""} aria-describedby="new-count-error"
        />
        <p className="error" id="new-count-error">{tried && countError}</p>

        <label htmlFor="new-notes">Notes (optional)</label>
        <input
          id="new-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200}
          placeholder="Size, where it's kept"
        />

        <span className="label">Photo (optional)</span>
        <div className="photo-row">
          <img className="photo" src={photo || "/no-photo.svg"} alt={photo ? "The photo you picked" : "No photo yet"} />
          <label className="file">
            {photo ? "Change photo" : "Add photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} aria-describedby="new-photo-error" />
          </label>
          {photo && <button type="button" onClick={() => setPhoto("")}>Remove</button>}
        </div>
        <p className="error" id="new-photo-error">{photoError}</p>

        <label className="check">
          <input type="checkbox" checked={canCheckOut} onChange={(e) => setCanCheckOut(e.target.checked)} />
          People can check this out
        </label>

        <button className="primary" type="submit" disabled={saving || shrinking}>{saving ? "Adding…" : "Add item"}</button>
      </form>
      {saveError && <p className="error" role="alert">{saveError}</p>}
    </section>
  );
}
