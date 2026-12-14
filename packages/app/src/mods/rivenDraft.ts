import { MAX_RANK, type RivenInput, type RivenResult, rivenOf } from '@abacus/data/riven/rivenOf';
import { AMOUNT_UNITS, RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import { rivenKindOf, type RivenReading, rivenReadingOf } from '@abacus/data/riven/rivenReading';
import { isCurse } from '@abacus/data/riven/rivenRolls';
import { RIVEN_STATS, type RivenStatId } from '@abacus/data/riven/rivenStats';
import type { Polarity } from '@abacus/data/schema/module';
import type { RivenKind, RivenTrait } from '@abacus/data/schema/rivenTrait';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Unit } from '@/format/units';

export type StatDraft = { readonly stat?: RivenStatId; readonly value?: number };

/**
 * A riven as typed, at max rank: two or three positives, a spliced trait among them, and a negative
 * or none, `{}` once added with no stat yet (ABA-352, ABA-370). Values are as its card shows them.
 */
export type RivenDraft = {
  readonly positives: readonly StatDraft[];
  readonly negative?: StatDraft | undefined;
  readonly polarity?: Polarity | undefined;
};

export const EMPTY_DRAFT: RivenDraft = { positives: [{}, {}] };

/** Its stats in place order: the positives, then the negative, where it has one. */
export const statsOf = ({ positives, negative }: RivenDraft) => positives.concat(negative ?? []);

/** A positive is any stat; a negative is never a spliced trait. */
export const POSITIVE_IDS = Object.keys(RIVEN_STATS) as readonly RivenStatId[];
export const NEGATIVE_IDS = POSITIVE_IDS.filter((id) => RIVEN_STATS[id].spliced !== true);

const AMOUNTS: Readonly<Record<string, Unit>> = { m: 'metre', s: 'second' };

/** The unit a stat's field shows, as the card does: 136.7%, x1.46, 2.7 m. */
export const unitOf = (stat: RivenStatId): Unit => {
  const { shown } = RIVEN_STATS[stat];
  if (shown !== 'amount') return shown;
  return AMOUNTS[AMOUNT_UNITS[stat] ?? ''] ?? 'count';
};

/** A field holds a percentage as a fraction, as every field does; the card shows it ×100. */
export const shownOf = (stat: RivenStatId, value: number) =>
  unitOf(stat) === 'percent' ? value * 100 : value;

/** A value as the card shows it, as its field holds it: 120.3% is 1.203. */
export const fieldValueOf = (stat: RivenStatId, shown: number) =>
  unitOf(stat) === 'percent' ? shown / 100 : shown;

/** The riven stats of the library, by id: what each rolls (ABA-342). */
export type Traits = ReadonlyMap<RivenStatId, RivenTrait>;

/** What decides a value's sign: the weapon's kind of riven, and what each stat rolls. */
export type Side = { readonly kind: RivenKind | undefined; readonly traits: Traits };

/** Whether a value as the card shows it is a negative's. Where the weapon takes no riven, minus is. */
export const isNegativeOf = (stat: RivenStatId, value: number, { kind, traits }: Side) => {
  const trait = traits.get(stat);
  const shown = shownOf(stat, value);
  const curse = kind === undefined || trait === undefined ? undefined : isCurse(trait, kind, shown);
  return curse ?? value < 0;
};

/**
 * A value signed as its side shows it, whichever way it was typed: a negative's Toxin is -50%, its
 * Weapon Recoil +50%, its Damage to Grineer x0.88.
 */
export const signedOf = (
  stat: RivenStatId,
  value: number,
  side: Side & { isNegative: boolean },
) => {
  if (isNegativeOf(stat, value, side) === side.isNegative) return value;
  return unitOf(stat) === 'multiplier' ? 2 - value : -value;
};

/** What the draft's stats say of it: each stat's reading by its place, and the name they give. */
export type DraftReading = {
  readonly stats: ReadonlyMap<number, RivenReading['stats'][number]>;
  readonly name: string | undefined;
};

/** Each typed stat read for the weapon's kind of riven: none where the weapon takes none. */
export const draftReadingOf = (draft: RivenDraft, weapon: Weapon, traits: Traits): DraftReading => {
  const kind = rivenKindOf(weapon);
  if (kind === undefined) return { stats: new Map(), name: undefined };
  const typed = statsOf(draft).flatMap(({ stat, value }, at) => {
    const trait = stat === undefined ? undefined : traits.get(stat);
    if (trait === undefined || value === undefined) return [];
    return [{ at, trait, shown: shownOf(trait.id, value) }];
  });
  const { stats, name } = rivenReadingOf(typed, { kind, rank: MAX_RANK });
  const byPlace = stats.flatMap((reading, index) => {
    const at = typed[index]?.at;
    return at === undefined ? [] : [[at, reading] as const];
  });
  return { stats: new Map(byPlace), name };
};

// shortcut: drops " Prime" alone; a Wraith or Vandal keeps its word in the riven's name.
/** The riven's name, as the game gives it: its weapon's, then its rolls'. */
const nameOf = (weapon: Weapon, rolled: string) =>
  `${weapon.name.replace(/ Prime$/, '')} ${rolled}`;

/** A name as an id's slug: "My Lancer" is my-lancer. */
export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

const inputOf = (draft: RivenDraft, weapon: Weapon, name: string): RivenInput => ({
  id: `user:${slugOf(name)}`,
  name,
  gameVersion: weapon.gameVersion,
  slot: weapon.slot,
  classes: weapon.class,
  ...(weapon.family === undefined ? {} : { family: weapon.family }),
  ...(draft.polarity === undefined ? {} : { polarity: draft.polarity }),
  stats: statsOf(draft).flatMap(({ stat, value }) =>
    stat === undefined || value === undefined ? [] : [{ stat, shown: shownOf(stat, value) }],
  ),
});

const valueProblems = (draft: RivenDraft) =>
  statsOf(draft).flatMap(({ stat, value }) =>
    stat !== undefined && value === undefined ? [`${RIVEN_LABELS[stat]} needs its value`] : [],
  );

/** The riven a draft makes for a weapon's slot and classes, or why it can't yet. */
export const rivenOfDraft = (
  draft: RivenDraft,
  weapon: Weapon,
  reading: DraftReading,
): RivenResult => {
  const problems = [
    ...(reading.name === undefined ? ['Give it two positives'] : []),
    ...valueProblems(draft),
  ];
  if (problems.length > 0 || reading.name === undefined) return { ok: false, problems };
  return rivenOf(inputOf(draft, weapon, nameOf(weapon, reading.name)));
};

/** Its card as far as it is typed: a bare riven till its stats make one. */
export const cardOf = (draft: RivenDraft, weapon: Weapon, reading: DraftReading) => {
  const name = nameOf(weapon, reading.name ?? 'Riven');
  const made = rivenOf(inputOf(draft, weapon, name));
  const card = made.ok ? made : rivenOf(inputOf(EMPTY_DRAFT, weapon, name));
  return card.ok ? card.module : undefined;
};
