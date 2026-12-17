// The rules of borrowing. Everything here is a pure function: no database, no screen, no clock
// of its own ("now" is always passed in), so every rule can be tested instantly.

import type { Checkout, Item, LoanTimes } from "./types.ts";

const MINUTE = 60_000;
const USUAL_MINUTES = Number(import.meta.env.VITE_LOAN_MINUTES ?? 60);
export const MAX_MINUTES = 7 * 24 * 60;

export const loanMinutes = (times: LoanTimes): number => times.loanMinutes ?? USUAL_MINUTES;
export const extendMinutes = (times: LoanTimes): number => times.extendMinutes ?? USUAL_MINUTES;

/** How long this checkout gets in total, counting its extension if it was used. */
export function allowedMs(checkout: Checkout): number {
  return (loanMinutes(checkout) + (checkout.extended ? extendMinutes(checkout) : 0)) * MINUTE;
}

export function dueAt(checkout: Checkout): Date {
  return new Date(checkout.checkedOutAt.getTime() + allowedMs(checkout));
}

/** Positive while there is time left, negative once it's late. */
export function msLeft(checkout: Checkout, now: Date): number {
  return dueAt(checkout).getTime() - now.getTime();
}

// "Flagged" is worked out from the times, never stored. A stored flag would need a server awake
// to set it; this one is right even if every phone was off when time ran out.
export function isOverdue(checkout: Checkout, now: Date): boolean {
  return checkout.returnedAt === null && msLeft(checkout, now) < 0;
}

export function wasReturnedLate(checkout: Checkout): boolean {
  return checkout.returnedAt !== null && msLeft(checkout, checkout.returnedAt) < 0;
}

export function canExtend(checkout: Checkout, now: Date): boolean {
  return checkout.returnedAt === null && !checkout.extended && extendMinutes(checkout) > 0 && !isOverdue(checkout, now);
}

export function noneLeft(item: Item): boolean {
  return item.quantity !== null && item.out >= item.quantity;
}

/** Tidies a typed name. Returns null if it isn't usable as a name. */
export function cleanName(typed: string): string | null {
  const name = typed.trim().replace(/\s+/g, " ");
  const hasTwoLetters = (name.match(/\p{L}/gu) ?? []).length >= 2;
  return hasTwoLetters && name.length <= 60 ? name : null;
}

/** 59:32, or 1:12:05 when there's more than an hour. */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.abs(ms) / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/** "1 hour", "45 min" or "1 h 30 min", for buttons and settings. */
export function formatLength(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (rest > 0) return `${hours} h ${rest} min`;
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/** "12 min", "2 h 5 min" or "3 days", for reports. */
export function formatDuration(ms: number): string {
  const minutes = Math.floor(Math.abs(ms) / MINUTE);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} days`;
}

/** Late returns that still count. Something still out can't be cleared, only returned. */
export function hasLateFlag(checkout: Checkout): boolean {
  return wasReturnedLate(checkout) && !checkout.flagCleared;
}

/** "Sam Lee" and "sam  lee" are the same person. */
export function samePerson(a: string, b: string): boolean {
  return personKey(a) === personKey(b);
}

const personKey = (name: string) => name.toLowerCase().replace(/\s+/g, " ");

export interface PersonFlags {
  personName: string;
  flags: number;
}

/** How many flags each person has, most first. "Sam Lee" and "sam  lee" count as one person. */
export function countFlags(flagged: Checkout[]): PersonFlags[] {
  const people = new Map<string, PersonFlags>();
  for (const { personName } of flagged) {
    const key = personKey(personName);
    const person = people.get(key) ?? { personName, flags: 0 };
    person.flags += 1;
    people.set(key, person);
  }
  return [...people.values()].sort((a, b) => b.flags - a.flags);
}
