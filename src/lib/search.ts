// Which resorts take a stay, pure: callers pass the stays held at each resort (see db.heldOverlapping).
import type { Destination } from '../data/destinations';
import { roomsLeft, type Stay } from './booking';

export const resortKey = (destination: string, resort: string) => `${destination}/${resort}`;

export interface Available {
  destination: string;
  destinationSlug: string;
  resort: string;
  slug: string;
  pricePerNight: number;
  roomsLeft: number;
}

/** Every resort with a room free on every night of the stay, in seed order. */
export function availableResorts(destinations: Destination[], stay: Stay, held: Map<string, Stay[]>): Available[] {
  return destinations.flatMap((d) =>
    d.resorts
      .map((r) => ({
        destination: d.name,
        destinationSlug: d.slug,
        resort: r.name,
        slug: r.slug,
        pricePerNight: r.pricePerNight,
        roomsLeft: roomsLeft(stay, r.rooms, held.get(resortKey(d.slug, r.slug)) ?? []),
      }))
      .filter((r) => r.roomsLeft > 0),
  );
}
