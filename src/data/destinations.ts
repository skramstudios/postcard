// Fixed seed data: every run, and every recording, shows the same screens.
// All resorts are invented.

export interface Resort {
  slug: string;
  name: string;
  blurb: string;
  pricePerNight: number;
  rooms: number; // how many stays the resort takes on one night
}

export interface Destination {
  slug: string;
  name: string;
  region: string;
  tagline: string;
  intro: string;
  photo: string; // file in public/images
  photoAlt: string;
  resorts: Resort[];
}

export const destinations: Destination[] = [
  {
    slug: 'aruba',
    name: 'Aruba',
    region: 'Caribbean',
    tagline: 'White sand, steady trade winds, and palm shade by noon.',
    intro:
      'A dry, sunny island with long beaches on the west coast and a rugged, windswept north. Mornings belong to the water; afternoons to a hammock.',
    photo: 'aruba.jpg',
    photoAlt: 'Palm trees and thatched sun shelters on a white sand beach in Aruba',
    resorts: [
      { slug: 'palmera-cove', name: 'Palmera Cove', blurb: 'Thatched cabanas a few steps from the surf, with a breakfast terrace over the sand.', pricePerNight: 340, rooms: 3 },
      { slug: 'casa-divi', name: 'Casa Divi', blurb: 'A quiet one-suite house behind the dunes, built around a shaded courtyard.', pricePerNight: 265, rooms: 1 },
      { slug: 'sol-y-brisa', name: 'Sol y Brisa', blurb: 'Family suites, a lagoon pool, and snorkel gear at the front desk.', pricePerNight: 410, rooms: 4 },
    ],
  },
  {
    slug: 'fiji',
    name: 'Fiji',
    region: 'South Pacific',
    tagline: 'Green hills, clear lagoons, and a beach with nobody on it.',
    intro:
      'Island time, taken seriously. Boats leave from the beach, the reef is a short swim out, and dinner is whatever came in that morning.',
    photo: 'fiji.jpg',
    photoAlt: 'A sandy beach and green hills above a turquoise lagoon in Fiji',
    resorts: [
      { slug: 'vale-lagoon', name: 'Vale Lagoon', blurb: 'Eight thatched bures along a protected bay, with kayaks included.', pricePerNight: 385, rooms: 2 },
      { slug: 'reef-house', name: 'Reef House', blurb: 'A dive-friendly lodge with its own boat and a long communal table.', pricePerNight: 295, rooms: 3 },
      { slug: 'moana-ridge', name: 'Moana Ridge', blurb: 'Hillside villas with a view over the whole lagoon, and a path down to the sand.', pricePerNight: 520, rooms: 1 },
    ],
  },
  {
    slug: 'grand-canyon',
    name: 'Grand Canyon',
    region: 'Arizona',
    tagline: 'A mile deep, and best at the edges of the day.',
    intro:
      'Rock that took two billion years to lay down, lit orange at sunrise and violet at dusk. Stay near the rim so the light finds you.',
    photo: 'grand-canyon.jpg',
    photoAlt: 'Sunlit red cliffs and deep shadow in the Grand Canyon',
    resorts: [
      { slug: 'rimstone-lodge', name: 'Rimstone Lodge', blurb: 'Stone cabins with porches that face the sunrise.', pricePerNight: 245, rooms: 2 },
      { slug: 'juniper-station', name: 'Juniper Station', blurb: 'A converted trading post with a fireplace lounge and a trail map on every table.', pricePerNight: 190, rooms: 3 },
      { slug: 'copper-mesa-inn', name: 'Copper Mesa Inn', blurb: 'Quiet rooms, a hot breakfast, and a shuttle to the rim at first light.', pricePerNight: 215, rooms: 2 },
    ],
  },
  {
    slug: 'lake-louise',
    name: 'Lake Louise',
    region: 'Alberta',
    tagline: 'Glacier water the colour of jade, and red canoes at the dock.',
    intro:
      'A small lake under a very large mountain. Paddle at dawn, walk the shore after lunch, and be back by the stove before dark.',
    photo: 'lake-louise.jpg',
    photoAlt: 'Two red canoes on a turquoise lake below snow-streaked mountains at Lake Louise',
    resorts: [
      { slug: 'larch-hollow', name: 'Larch Hollow', blurb: 'Timber chalets in the trees, ten minutes on foot from the lakeshore.', pricePerNight: 360, rooms: 2 },
      { slug: 'glacier-point-lodge', name: 'Glacier Point Lodge', blurb: 'A lakeside lodge with a boathouse, a sauna, and a hall built for wet boots.', pricePerNight: 470, rooms: 1 },
    ],
  },
];

export function findDestination(slug: string): Destination | undefined {
  return destinations.find((d) => d.slug === slug);
}

export function findResort(dest: Destination | undefined, slug: string): Resort | undefined {
  return dest?.resorts.find((r) => r.slug === slug);
}
