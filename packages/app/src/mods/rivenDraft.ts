import { type RivenResult, rivenOf } from '@abacus/data/riven/rivenOf';
import { AMOUNT_UNITS, RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import { rivenKindOf, type RivenReading, rivenReadingOf } from '@abacus/data/riven/rivenReading';
import { RIVEN_STATS, type RivenStatId } from '@abacus/data/riven/rivenStats';
import type { Polarity } from '@abacus/data/schema/module';
import type { RivenTrait } from '@abacus/data/schema/rivenTrait';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Unit } from '@/format/units';
import type { Option } from '@/ui/options';

export type StatDraft = { readonly stat?: RivenStatId; readonly value?: number };

/** A riven as it is typed in: four stats, then the spliced trait. */
export type RivenDraft = {
  readonly name: string;
  readonly rank: number;
  readonly drain?: number | undefined;
  readonly polarity?: Polarity | undefined;
  readonly stats: readonly StatDraft[];
};

const IDS = Object.keys(RIVEN_STATS) as readonly RivenStatId[];
const optionOf = (id: RivenStatId): Option => ({ id, label: RIVEN_LABELS[id] });

/** The four stats' choices, and the spliced trait's. */
export const STAT_IDS = IDS.filter((id) => !('spliced' in RIVEN_STATS[id]));
export const SPLICED_IDS = IDS.filter((id) => 'spliced' in RIVEN_STATS[id]);
export const STAT_OPTIONS = STAT_IDS.map(optionOf);
export const SPLICED_OPTIONS = SPLICED_IDS.map(optionOf);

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

/** What the draft's stats say of it: each stat's reading by its place, and the name they give. */
export type DraftReading = {
  readonly stats: ReadonlyMap<number, RivenReading['stats'][number]>;
  readonly name: string | undefined;
};

/** Each typed stat read for the weapon's kind of riven: none where the weapon takes none. */
export const draftReadingOf = (draft: RivenDraft, weapon: Weapon, traits: Traits): DraftReading => {
  const kind = rivenKindOf(weapon);
  const typed = draft.stats.flatMap(({ stat, value }, at) => {
    const trait = stat === undefined ? undefined : traits.get(stat);
    if (trait === undefined || value === undefined) return [];
    return [{ at, trait, shown: shownOf(trait.id, value) }];
  });
  if (kind === undefined) return { stats: new Map(), name: undefined };
  const { stats, name } = rivenReadingOf(typed, { kind, rank: draft.rank });
  const byPlace = stats.flatMap((reading, index) => {
    const at = typed[index]?.at;
    return at === undefined ? [] : [[at, reading] as const];
  });
  return { stats: new Map(byPlace), name };
};

// shortcut: drops " Prime" alone; a Wraith or Vandal keeps its word, which the user can type over.
/** The riven's name: the one typed, else its weapon's and its rolls', as the game names it. */
const nameOf = (draft: RivenDraft, weapon: Weapon, rolled: string | undefined) => {
  const typed = draft.name.trim();
  if (typed !== '' || rolled === undefined) return typed;
  return `${weapon.name.replace(/ Prime$/, '')} ${rolled}`;
};

/** A name as an id's slug: "My Lancer" is my-lancer. */
export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

const draftProblems = ({ stats }: RivenDraft, name: string) => [
  ...(slugOf(name) === '' ? ['Name the riven, or give it two stats'] : []),
  ...stats.flatMap(({ stat, value }) =>
    stat !== undefined && value === undefined ? [`${RIVEN_LABELS[stat]} needs its value`] : [],
  ),
];

/** The riven a draft makes for a weapon's slot and classes, or why it can't yet. */
export const rivenOfDraft = (
  draft: RivenDraft,
  weapon: Weapon,
  reading: DraftReading,
): RivenResult => {
  const name = nameOf(draft, weapon, reading.name);
  const problems = draftProblems(draft, name);
  if (problems.length > 0) return { ok: false, problems };
  const { rank, drain, polarity, stats } = draft;
  return rivenOf({
    id: `user:${slugOf(name)}`,
    name,
    gameVersion: weapon.gameVersion,
    slot: weapon.slot,
    classes: weapon.class,
    rank,
    ...(drain === undefined ? {} : { drain }),
    ...(polarity === undefined ? {} : { polarity }),
    stats: stats.flatMap(({ stat, value }) =>
      stat === undefined || value === undefined ? [] : [{ stat, shown: shownOf(stat, value) }],
    ),
  });
};
