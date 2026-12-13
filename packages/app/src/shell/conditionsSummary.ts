import type { Library } from '@abacus/data/load/library';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { zoomOf } from '@/combat/combat';
import { type Switched, startingStacks } from '@/conditions/conditionals';
import type { PlayerReader } from '@/conditions/playerReaders';
import { formatShare, formatStat } from '@/format/numbers';

import type { Build } from './builds';

/** The fight conditions dialog's tabs, in order, each summed up by a line on the build screen. */
export const CONDITIONS_TABS = [
  { id: 'combat', label: 'Combat and effort' },
  { id: 'conditionals', label: 'Conditionals' },
  { id: 'buffs', label: 'Buffs and debuffs' },
] as const;

export type ConditionsTab = (typeof CONDITIONS_TABS)[number]['id'];

/** The buffs named before the rest are counted. */
const NAMED_BUFFS = 2;

const capitalised = (text: string) => `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;

/** A gun's aim: "Aiming" or "Not aiming"; a melee weapon has none. */
const aimingWords = ({ build }: Scenario, weapon: Weapon) => {
  if (weapon.melee !== undefined) return [];
  return [zoomOf(build, weapon) !== undefined || build.aiming === true ? 'Aiming' : 'Not aiming'];
};

const shotWords = ({ head, weakPoint }: Scenario['aim']) =>
  head > 0 ? `${capitalised(weakPoint ?? 'head')} ${formatShare(head)}` : 'Body shots';

/** "Body shots at 10 m", "Head 25% at 20 m", then "Misses by 2 m" where they miss. */
const effortWords = ({ aim, distance }: Scenario) => [
  `${shotWords(aim)} at ${formatStat(distance)} m`,
  ...(aim.missBy !== undefined && aim.missBy > 0 ? [`Misses by ${formatStat(aim.missBy)} m`] : []),
];

/** "Strength 100% · 20 s · Not aiming · Body shots at 10 m": the first tab's settings, every one. */
export const combatSummaryOf = (scenario: Scenario, weapon: Weapon) =>
  [
    `Strength ${formatShare(scenario.build.abilityStrength ?? 1)}`,
    `${formatStat(scenario.duration)} s`,
    ...aimingWords(scenario, weapon),
    ...(scenario.build.incarnonForm === true ? ['Incarnon form'] : []),
    ...effortWords(scenario),
  ].join(' · ');

/** What the Conditionals tab holds that its line sums up. */
type ConditionalsTab = {
  readonly switches: readonly Switched[];
  readonly readers?: readonly PlayerReader[];
  /** The row that reloads by holstering, where something reloads the weapon so (`holsterRowOf`). */
  readonly holster?: { readonly stacks?: number };
};

/**
 * "2 of 3 on · Reloads while holstered · 150 of 150 energy · 1.5 kills/s": the conditionals that
 * start with stacks, but those aiming sets, which aren't set there, reloading by holstering where it
 * is on, the energy where a module reads it, and the kills elsewhere where any are set.
 */
export const conditionalsSummaryOf = (
  { switches, readers = [], holster }: ConditionalsTab,
  scenario: Scenario,
) => {
  const counted = switches.filter(({ trigger }) => trigger !== 'whileAiming');
  const on = counted.filter((each) => startingStacks(each, scenario.build.conditionals, false) > 0);
  const kills = scenario.killRate === undefined ? [] : [`${formatStat(scenario.killRate)} kills/s`];
  const holstered = holster?.stacks === 1 ? ['Reloads while holstered'] : [];
  const count = `${String(on.length)} of ${String(counted.length)} on`;
  const energy = energyOf(readers, scenario.build.player);
  return [
    counted.length === 0 ? 'None in the build' : count,
    ...holstered,
    ...energy,
    ...kills,
  ].join(' · ');
};

/** The energy set, where a module reads it: "150 of 150 energy", or "150 energy" with no max read. */
const energyOf = (readers: readonly PlayerReader[], { energy = 0, maxEnergy = 0 }: Player = {}) => {
  const read = new Set(readers.flatMap(({ fields }) => fields.map(({ key }) => key)));
  if (read.has('maxEnergy')) return [`${formatStat(energy)} of ${formatStat(maxEnergy)} energy`];
  return read.has('energy') ? [`${formatStat(energy)} energy`] : [];
};

/** "Roar, Eclipse (Solar) +1": the first two by name and how many more, or "None in the fight". */
export const buffsSummaryOf = ({ buffs = [] }: Build, library: Library) => {
  if (buffs.length === 0) return 'None in the fight';
  const names = buffs
    .slice(0, NAMED_BUFFS)
    .map(({ moduleId }) => library.modules.get(moduleId)?.name ?? moduleId)
    .join(', ');
  const more = buffs.length - NAMED_BUFFS;
  return more > 0 ? `${names} +${String(more)}` : names;
};
