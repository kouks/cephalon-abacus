import type { Formation } from '@abacus/data/schema/group';

/** A place in metres: the player at the origin, facing along y. */
export type Point = { readonly x: number; readonly y: number };

/** A place in a preset's layout, and the pack it stands in (0 where the preset has none). */
export type Spot = Point & { readonly pack: number };

/** How far an enemy may stray from its place on each axis, and a pack's centre from its own. */
type Stray = { readonly member: number; readonly pack: number };

type Rows = { readonly across: number; readonly apart: number };

/** Rows of so many abreast, `across` apart, the rows `apart`: each row centred on the y axis. */
const inRows = (count: number, perRow: number, { across, apart }: Rows): Spot[] =>
  Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / perRow);
    const abreast = Math.min(perRow, count - row * perRow);
    return { x: ((index % perRow) - (abreast - 1) / 2) * across, y: row * apart, pack: 0 };
  });

const PACK_SIZE = 4;
/** Metres between neighbours on a pack's ring. */
const IN_PACK = 1.5;
const PACK_APART = 8;

/** A pack of `size` on a ring with IN_PACK between neighbours, around its centre. */
const ringOf = (size: number, centre: Spot): Spot[] => {
  const radius = size <= 1 ? 0 : IN_PACK / 2 / Math.sin(Math.PI / size);
  return Array.from({ length: size }, (_, index) => {
    const angle = (2 * Math.PI * index) / size;
    return {
      ...centre,
      x: centre.x + radius * Math.sin(angle),
      y: centre.y - radius * Math.cos(angle),
    };
  });
};

/** Packs of about PACK_SIZE, as even as they can be, their centres on a square grid. */
const inPacks = (count: number): Spot[] => {
  const packs = Math.max(1, Math.round(count / PACK_SIZE));
  const across = Math.ceil(Math.sqrt(packs));
  const centres = inRows(packs, across, { across: PACK_APART, apart: PACK_APART });
  return centres.flatMap((centre, pack) => {
    const size = Math.floor(count / packs) + (pack < count % packs ? 1 : 0);
    return ringOf(size, { ...centre, pack });
  });
};

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** A sunflower spiral's scale: about 1.1 m between neighbours, never less than 1 m. */
const SPIRAL = 0.65;

/** A tight blob: Vogel's sunflower spiral around the origin. */
const huddled = (count: number): Spot[] =>
  Array.from({ length: count }, (_, index) => {
    const radius = SPIRAL * Math.sqrt(index + 0.5);
    const angle = index * GOLDEN_ANGLE;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), pack: 0 };
  });

type Preset = { readonly spots: (count: number) => Spot[]; readonly stray: Stray };

/**
 * The presets (BIBLE §18): our model of where enemies stand, not the game's. Spacing less twice
 * the stray, along each axis or across, keeps every two enemies a body apart (BODY).
 */
const PRESETS: Readonly<Record<Formation, Preset>> = {
  hallway: {
    spots: (count) => inRows(count, 2, { across: 2, apart: 2.5 }),
    stray: { member: 0.6, pack: 0 },
  },
  'single-file': {
    spots: (count) => inRows(count, 1, { across: 0, apart: 1.5 }),
    stray: { member: 0.25, pack: 0 },
  },
  spread: {
    spots: (count) => inRows(count, Math.ceil(Math.sqrt(count)), { across: 4, apart: 4 }),
    stray: { member: 1.5, pack: 0 },
  },
  packs: { spots: inPacks, stray: { member: 0.25, pack: 2 } },
  huddle: { spots: huddled, stray: { member: 0.15, pack: 0 } },
};

/** The closest two enemies may stand, in metres: a body. */
export const BODY = 0.5;

type Sizing = { readonly count: number; readonly distance: number };

/** A preset's layout of so many, its nearest at `distance`, and how far each may stray. */
export const presetOf = (formation: Formation, { count, distance }: Sizing) => {
  const { spots, stray } = PRESETS[formation];
  const nominal = spots(count);
  const front = Math.min(...nominal.map(({ y }) => y));
  return { spots: nominal.map((spot) => ({ ...spot, y: spot.y - front + distance })), stray };
};
