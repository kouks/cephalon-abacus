import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { zoomOf } from '@/combat/combat';
import { type Switched, startingStacks } from '@/conditions/conditionals';
import { formatShare, formatStat } from '@/format/numbers';

import type { Build } from './builds';

/** The fight conditions dialog's tabs, in order, each summed up by a line on the build screen. */
export const CONDITIONS_TABS = [
  { id: 'warframe', label: 'Warframe' },
  { id: 'combat', label: 'Combat and effort' },
  { id: 'conditionals', label: 'Conditionals' },
  { id: 'buffs', label: 'Buffs and debuffs' },
] as const;

export type ConditionsTab = (typeof CONDITIONS_TABS)[number]['id'];

/** The tabs the weapon has: a melee weapon has no Combat and effort, as the Melee dialog sets it up. */
export const tabsFor = (weapon: Weapon) =>
  weapon.melee === undefined
    ? CONDITIONS_TABS
    : CONDITIONS_TABS.filter(({ id }) => id !== 'combat');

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

/**
 * "Body shots at 10 m", "Head 25% at 20 m", then "Misses by 2 m" where they miss. A melee weapon's
 * have no distance, as it moves to each target (ABA-620): "Head 15%".
 */
const effortWords = ({ aim, distance }: Scenario, weapon: Weapon) => [
  weapon.melee === undefined ? `${shotWords(aim)} at ${formatStat(distance)} m` : shotWords(aim),
  ...(aim.missBy !== undefined && aim.missBy > 0 ? [`Misses by ${formatStat(aim.missBy)} m`] : []),
];

/**
 * "Not aiming", "Body shots at 10 m": the Combat and effort tab's settings, every one. The fight's
 * length is the run's (ABA-382).
 */
export const combatPartsOf = (scenario: Scenario, weapon: Weapon) => [
  ...aimingWords(scenario, weapon),
  ...(scenario.build.incarnonForm === true ? ['Incarnon form'] : []),
  ...effortWords(scenario, weapon),
];

/** "Not aiming · Body shots at 10 m". */
export const combatSummaryOf = (scenario: Scenario, weapon: Weapon) =>
  combatPartsOf(scenario, weapon).join(' · ');

/** What the Conditionals tab holds that its line sums up. */
export type ConditionalsTab = {
  readonly switches: readonly Switched[];
  /** The row that reloads by holstering, where something reloads the weapon so (`holsterRowOf`). */
  readonly holster?: { readonly name: string; readonly trigger: string; readonly stacks?: number };
};

/** The conditionals the tab sets: not those aiming sets, which the Combat tab does. */
export const countedOf = (switches: readonly Switched[]) =>
  switches.filter(({ trigger }) => trigger !== 'whileAiming');

/** The kills elsewhere that count: a battle group's fight has its own alone (ABA-593). */
export const killRateIn = ({ killRate, group }: Scenario) =>
  group === undefined ? killRate : undefined;

/**
 * "2 of 3 on · Reloads while holstered · 1.5 kills/s · 0.2 casts/s": the conditionals that start
 * with stacks, but those aiming sets, which aren't set there, reloading by holstering where it is on,
 * and the kills elsewhere and ability casts where any are set.
 */
export const conditionalsSummaryOf = (
  { switches, holster }: ConditionalsTab,
  scenario: Scenario,
) => {
  const counted = countedOf(switches);
  const on = counted.filter((each) => startingStacks(each, scenario.build.conditionals, false) > 0);
  const killRate = killRateIn(scenario);
  const kills = killRate === undefined ? [] : [`${formatStat(killRate)} kills/s`];
  const casts = scenario.castRate === undefined ? [] : [`${formatStat(scenario.castRate)} casts/s`];
  const holstered = holster?.stacks === 1 ? ['Reloads while holstered'] : [];
  const count = `${String(on.length)} of ${String(counted.length)} on`;
  const first = counted.length === 0 ? 'None in the build' : count;
  return [first, ...holstered, ...kills, ...casts].join(' · ');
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
