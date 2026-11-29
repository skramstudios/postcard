import { describe, expect, it } from 'vitest';
import { destinations } from '../../src/data/destinations';
import { availableResorts, resortKey } from '../../src/lib/search';

const stay = { checkIn: '2026-12-10', checkOut: '2026-12-13' };

describe('availableResorts', () => {
  it('lists every resort, with its rooms, when nothing is held', () => {
    const all = availableResorts(destinations, stay, new Map());
    expect(all).toHaveLength(destinations.flatMap((d) => d.resorts).length);
    expect(all[0]).toMatchObject({ destination: 'Aruba', resort: 'Palmera Cove', roomsLeft: 3 });
  });

  it('leaves out a resort that is full on a night of the stay and counts rooms on the rest', () => {
    const held = new Map([
      [resortKey('aruba', 'casa-divi'), [{ checkIn: '2026-12-12', checkOut: '2026-12-14' }]],
      [resortKey('aruba', 'palmera-cove'), [{ checkIn: '2026-12-09', checkOut: '2026-12-11' }]],
    ]);
    const found = availableResorts(destinations, stay, held);
    expect(found.find((r) => r.slug === 'casa-divi')).toBeUndefined();
    expect(found.find((r) => r.slug === 'palmera-cove')?.roomsLeft).toBe(2);
  });

  it('keeps a resort whose only booking ends the day the stay begins', () => {
    const held = new Map([[resortKey('aruba', 'casa-divi'), [{ checkIn: '2026-12-08', checkOut: '2026-12-10' }]]]);
    expect(availableResorts(destinations, stay, held).some((r) => r.slug === 'casa-divi')).toBe(true);
  });
});
