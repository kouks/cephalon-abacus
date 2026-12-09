import { type RivenResult, rivenOf } from '@abacus/data/riven/rivenOf';
import { AMOUNT_UNITS, RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import { RIVEN_STATS, type RivenStatId } from '@abacus/data/riven/rivenStats';
import type { Polarity } from '@abacus/data/schema/module';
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
const shownOf = (stat: RivenStatId, value: number) =>
  unitOf(stat) === 'percent' ? value * 100 : value;

/** A name as an id's slug: "My Lancer" is my-lancer. */
export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

const draftProblems = ({ name, stats }: RivenDraft) => [
  ...(slugOf(name) === '' ? ['Name the riven'] : []),
  ...stats.flatMap(({ stat, value }) =>
    stat !== undefined && value === undefined ? [`${RIVEN_LABELS[stat]} needs its value`] : [],
  ),
];

/** The riven a draft makes for a weapon's slot and classes, or why it can't yet. */
export const rivenOfDraft = (draft: RivenDraft, weapon: Weapon): RivenResult => {
  const problems = draftProblems(draft);
  if (problems.length > 0) return { ok: false, problems };
  const { name, rank, drain, polarity, stats } = draft;
  return rivenOf({
    id: `user:${slugOf(name)}`,
    name: name.trim(),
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
