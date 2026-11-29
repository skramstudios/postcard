// Booking rules, pure: no clock, no database. Callers pass today and the traveller's existing stays.

export interface Stay {
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD, the morning the traveller leaves
}

export const MAX_NIGHTS = 21;

const DAY_MS = 24 * 60 * 60 * 1000;

/** A real calendar date written YYYY-MM-DD, as a UTC day count, or null. */
export function parseDay(text: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const ms = Date.parse(`${text}T00:00:00Z`);
  if (Number.isNaN(ms)) return null;
  // Date.parse rolls 2026-02-31 into March; a round trip catches it.
  if (new Date(ms).toISOString().slice(0, 10) !== text) return null;
  return ms / DAY_MS;
}

export function nightsBetween(stay: Stay): number {
  const a = parseDay(stay.checkIn);
  const b = parseDay(stay.checkOut);
  return a === null || b === null ? 0 : b - a;
}

/** Two stays overlap when each starts before the other ends; leaving on the day another begins is fine. */
export function overlaps(a: Stay, b: Stay): boolean {
  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}

export type StayCheck = { ok: true; stay: Stay; nights: number } | { ok: false; errors: string[] };

export function validateStay(input: { checkIn: string; checkOut: string }, today: string, existing: Stay[] = []): StayCheck {
  const errors: string[] = [];
  const checkIn = input.checkIn.trim();
  const checkOut = input.checkOut.trim();
  const inDay = parseDay(checkIn);
  const outDay = parseDay(checkOut);

  if (inDay === null) errors.push('Pick a check-in date.');
  if (outDay === null) errors.push('Pick a check-out date.');
  if (errors.length > 0) return { ok: false, errors };

  const stay = { checkIn, checkOut };
  const nights = nightsBetween(stay);
  if (checkIn < today) errors.push('Check-in cannot be in the past.');
  if (nights < 1) errors.push('Check-out must be after check-in.');
  if (nights > MAX_NIGHTS) errors.push(`A stay can be at most ${MAX_NIGHTS} nights.`);
  if (errors.length === 0 && existing.some((e) => overlaps(e, stay))) {
    errors.push('You already hold a stay on some of those nights.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, stay, nights };
}

export function stayCost(nights: number, pricePerNight: number): number {
  return nights * pricePerNight;
}
