/** How many mods the arsenal has a row: its arcane is in a column of its own after them. */
const COLUMNS = 4;

/** How far apart the arsenal's rows are, as a share of how far apart its columns are. */
const ROW = 0.555;

/** How far the first row's names are under the arcane's, as the same share. */
const UNDER_ARCANE = { gun: 0.21, melee: 0.49 } as const;

/** The columns of the row a melee weapon has over its eight mods. */
const TOP: Readonly<Partial<Record<number, Place>>> = { 1: 'stance', 2: 'exilus' };

/** One of the eight mod slots, the exilus or a melee weapon's stance. */
export type Place = number | 'exilus' | 'stance';

/** Where a name is: its middle, and its line's height. */
export type Spot = { readonly x: number; readonly y: number; readonly height: number };

/** The names read in the arsenal that say where its slots are. */
export type Landmarks = {
  readonly mods: readonly Spot[];
  readonly arcane: Spot | undefined;
  readonly stance: Spot | undefined;
  readonly isMelee: boolean;
};

/**
 * How far apart the columns are: the least there is between two names in a row or, from how far
 * apart the rows are, in a column.
 */
// shortcut: where no two mods read are neighbours, they are taken for neighbours; measure the cards
// themselves if players import builds that bare.
const pitchOf = (names: readonly Spot[]) => {
  const gaps = names.flatMap((a, at) =>
    names.slice(at + 1).flatMap((b) => {
      const [across, down] = [Math.abs(a.x - b.x), Math.abs(a.y - b.y)];
      if (down <= a.height) return [across];
      return across <= a.height ? [down / ROW] : [];
    }),
  );
  const least = Math.min(...gaps);
  // Every gap is a number of columns, so together they say it closer than the least alone.
  const each = gaps.map((gap) => gap / Math.round(gap / least));
  return each.length === 0 ? undefined : each.reduce((sum, gap) => sum + gap, 0) / each.length;
};

/** The first slot's name, from the arcane's or, with none, from the first column and row read. */
const firstOf = ({ mods, arcane, stance, isMelee }: Landmarks, pitch: number) => {
  if (arcane !== undefined)
    return {
      x: arcane.x - COLUMNS * pitch,
      y: arcane.y + UNDER_ARCANE[isMelee ? 'melee' : 'gun'] * pitch,
    };
  const names = stance === undefined ? mods : [...mods, stance];
  const [xs, ys] = [names.map(({ x }) => x), names.map(({ y }) => y)];
  const top = Math.min(...ys);
  const row = ROW * pitch;
  const hasTop = isMelee && (stance !== undefined || Math.max(...ys) - top > 1.5 * row);
  return { x: Math.min(...xs), y: hasTop ? top + row : top };
};

/** A melee weapon's stance and exilus, in the row over the first. */
const meleeSide = (column: number, down: number) =>
  Math.round(down) === -1 ? TOP[column] : undefined;

/** A gun's exilus, in the arcane's column, half way down the two rows. */
const gunSide = (column: number, down: number) =>
  column === COLUMNS && Math.abs(down - 0.5) < 0.4 ? 'exilus' : undefined;

const modSlot = (across: number, down: number) => {
  const [column, row] = [Math.round(across), Math.round(down)];
  const isMod = column >= 0 && column < COLUMNS && (row === 0 || row === 1);
  return isMod ? row * COLUMNS + column : undefined;
};

/**
 * Which slot a name is in, by where it is (ABA-354): the arsenal's eight mods are two rows of four;
 * a gun's exilus is in the arcane's column, between the rows, and a melee weapon's beside its
 * stance, in a row over them. Undefined where the names read don't say where the slots are.
 */
export const placesOf = (landmarks: Landmarks) => {
  const { mods, stance, isMelee } = landmarks;
  const pitch = pitchOf(stance === undefined ? mods : [...mods, stance]);
  if (pitch === undefined) return undefined;
  const first = firstOf(landmarks, pitch);
  return ({ x, y }: Pick<Spot, 'x' | 'y'>): Place | undefined => {
    const [column, down] = [(x - first.x) / pitch, (y - first.y) / (ROW * pitch)];
    return (isMelee ? meleeSide : gunSide)(Math.round(column), down) ?? modSlot(column, down);
  };
};
