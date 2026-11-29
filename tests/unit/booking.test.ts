import { describe, expect, it } from 'vitest';
import { MAX_NIGHTS, nightsBetween, overlaps, parseDay, stayCost, validateStay } from '../../src/lib/booking';

const today = '2026-12-01';

describe('parseDay', () => {
  it('accepts a real date and rejects the rest', () => {
    expect(parseDay('2026-12-01')).not.toBeNull();
    expect(parseDay('2026-02-31')).toBeNull();
    expect(parseDay('2026-13-01')).toBeNull();
    expect(parseDay('12/01/2026')).toBeNull();
    expect(parseDay('')).toBeNull();
  });
  it('knows leap days', () => {
    expect(parseDay('2028-02-29')).not.toBeNull();
    expect(parseDay('2027-02-29')).toBeNull();
  });
});

describe('nights and cost', () => {
  it('counts nights across a month end', () => {
    expect(nightsBetween({ checkIn: '2026-12-30', checkOut: '2027-01-02' })).toBe(3);
  });
  it('multiplies by the nightly price', () => {
    expect(stayCost(3, 340)).toBe(1020);
  });
});

describe('overlaps', () => {
  const a = { checkIn: '2026-12-10', checkOut: '2026-12-14' };
  it('is true when ranges share a night', () => {
    expect(overlaps(a, { checkIn: '2026-12-13', checkOut: '2026-12-16' })).toBe(true);
    expect(overlaps(a, { checkIn: '2026-12-11', checkOut: '2026-12-12' })).toBe(true);
  });
  it('allows leaving on the day another stay begins', () => {
    expect(overlaps(a, { checkIn: '2026-12-14', checkOut: '2026-12-16' })).toBe(false);
    expect(overlaps(a, { checkIn: '2026-12-08', checkOut: '2026-12-10' })).toBe(false);
  });
});

describe('validateStay', () => {
  it('accepts a stay from today', () => {
    const r = validateStay({ checkIn: today, checkOut: '2026-12-04' }, today);
    expect(r).toEqual({ ok: true, stay: { checkIn: today, checkOut: '2026-12-04' }, nights: 3 });
  });
  it('asks for both dates', () => {
    const r = validateStay({ checkIn: '', checkOut: '' }, today);
    expect(r).toEqual({ ok: false, errors: ['Pick a check-in date.', 'Pick a check-out date.'] });
  });
  it('refuses a past check-in', () => {
    const r = validateStay({ checkIn: '2026-11-30', checkOut: '2026-12-03' }, today);
    expect(r.ok).toBe(false);
  });
  it('refuses check-out on or before check-in', () => {
    expect(validateStay({ checkIn: '2026-12-05', checkOut: '2026-12-05' }, today).ok).toBe(false);
    expect(validateStay({ checkIn: '2026-12-05', checkOut: '2026-12-04' }, today).ok).toBe(false);
  });
  it('caps the length of a stay', () => {
    expect(validateStay({ checkIn: '2026-12-02', checkOut: '2026-12-23' }, today).ok).toBe(true);
    const r = validateStay({ checkIn: '2026-12-02', checkOut: '2026-12-24' }, today);
    expect(r).toEqual({ ok: false, errors: [`A stay can be at most ${MAX_NIGHTS} nights.`] });
  });
  it('refuses a stay overlapping one the traveller holds', () => {
    const held = [{ checkIn: '2026-12-10', checkOut: '2026-12-14' }];
    expect(validateStay({ checkIn: '2026-12-12', checkOut: '2026-12-16' }, today, held).ok).toBe(false);
    expect(validateStay({ checkIn: '2026-12-14', checkOut: '2026-12-16' }, today, held).ok).toBe(true);
  });
  it('trims whitespace around the dates', () => {
    expect(validateStay({ checkIn: ' 2026-12-05 ', checkOut: '2026-12-06 ' }, today).ok).toBe(true);
  });
});
