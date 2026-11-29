import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { destinations, findDestination, findResort } from '../../src/data/destinations';

const root = resolve(import.meta.dirname, '../..');
const credits = readFileSync(resolve(root, 'CREDITS.md'), 'utf8');

describe('seed data', () => {
  it('has the four destinations, in order', () => {
    expect(destinations.map((d) => d.name)).toEqual(['Aruba', 'Fiji', 'Grand Canyon', 'Lake Louise']);
  });

  it('has unique slugs', () => {
    const slugs = destinations.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  describe.each(destinations)('$name', (d) => {
    it('has two or three resorts with a name, blurb, price and room count', () => {
      expect(d.resorts.length).toBeGreaterThanOrEqual(2);
      expect(d.resorts.length).toBeLessThanOrEqual(3);
      for (const r of d.resorts) {
        expect(r.name.length).toBeGreaterThan(0);
        expect(r.blurb.length).toBeGreaterThan(0);
        expect(r.pricePerNight).toBeGreaterThan(0);
        expect(Number.isInteger(r.rooms) && r.rooms >= 1).toBe(true);
      }
    });

    it('has a photo that exists, with alt text', () => {
      expect(existsSync(resolve(root, 'public/images', d.photo))).toBe(true);
      expect(d.photoAlt.length).toBeGreaterThan(0);
    });

    it('has its photo named in CREDITS.md', () => {
      expect(credits).toContain(`public/images/${d.photo}`);
    });
  });
});

describe('findResort', () => {
  it('finds a resort inside its destination', () => {
    expect(findResort(findDestination('fiji'), 'reef-house')?.name).toBe('Reef House');
  });
  it('is undefined for a missing destination or resort', () => {
    expect(findResort(undefined, 'reef-house')).toBeUndefined();
    expect(findResort(findDestination('fiji'), 'palmera-cove')).toBeUndefined();
  });
});
