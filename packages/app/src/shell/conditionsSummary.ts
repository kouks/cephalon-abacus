import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { type Switched, startingStacks } from '@/conditions/conditionals';
import { formatShare, formatStat } from '@/format/numbers';

import { type Build, DEFAULT_BUILDS } from './builds';

/** The buffs named before the rest are counted. */
const NAMED_BUFFS = 2;

export type ConditionsSummaryOptions = {
  readonly build: Build;
  readonly scenario: Scenario;
  readonly library: Library;
  /** The build's conditionals, as the engine lists them in a hit's trace. */
  readonly switches: readonly Switched[];
  /** The row that reloads by holstering, where something reloads the weapon so. */
  readonly holster?: { readonly stacks: number } | undefined;
};

const strengthWords = ({ abilityStrength = 1 }: Scenario['build']) =>
  abilityStrength === 1 ? [] : [`Strength ${formatShare(abilityStrength)}`];

const lengthWords = ({ duration }: Scenario) =>
  duration === DEFAULT_BUILDS.shared.duration ? [] : [`${formatStat(duration)} s`];

const capitalised = (text: string) => `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;

/** "Head 25% · 20 m · Misses by 2 m": the aim, distance and miss, where they aren't the defaults. */
const aimWords = ({ aim, distance }: Scenario) => [
  ...(aim.head > 0 ? [`${capitalised(aim.weakPoint ?? 'head')} ${formatShare(aim.head)}`] : []),
  ...(distance === DEFAULT_BUILDS.shared.distance ? [] : [`${formatStat(distance)} m`]),
  ...(aim.missBy !== undefined && aim.missBy > 0 ? [`Misses by ${formatStat(aim.missBy)} m`] : []),
];

const holsterWords = (holster: ConditionsSummaryOptions['holster']) =>
  holster?.stacks === 1 ? ['Reloads while holstered'] : [];

const killWords = ({ killRate }: Scenario) =>
  killRate === undefined ? [] : [`${formatStat(killRate)} kills/s`];

/** Those that start with no stacks, but those aiming sets, which aren't set here. */
const offWords = (switches: readonly Switched[], { conditionals }: Scenario['build']) => {
  const off = switches.filter(
    (each) => each.trigger !== 'whileAiming' && startingStacks(each, conditionals, false) === 0,
  ).length;
  if (off === 0) return [];
  return [`${String(off)} conditional${off === 1 ? '' : 's'} off`];
};

/** "Roar, Eclipse +1": the first two by name, and how many more. */
const buffWords = ({ buffs = [] }: Build, library: Library) => {
  if (buffs.length === 0) return [];
  const names = buffs
    .slice(0, NAMED_BUFFS)
    .map(({ moduleId }) => library.modules.get(moduleId)?.name ?? moduleId)
    .join(', ');
  const more = buffs.length - NAMED_BUFFS;
  return [more > 0 ? `${names} +${String(more)}` : names];
};

/**
 * What a folded conditions section says: only what isn't at its default, so it fits a line.
 * "Strength 245% · 60 s · Head 25% · 2 conditionals off · Roar, Eclipse +1 · Incarnon form", or
 * "Defaults".
 */
export const conditionsSummaryOf = ({
  build,
  scenario,
  library,
  switches,
  holster,
}: ConditionsSummaryOptions) => {
  const words = [
    ...strengthWords(scenario.build),
    ...lengthWords(scenario),
    ...aimWords(scenario),
    ...killWords(scenario),
    ...offWords(switches, scenario.build),
    ...buffWords(build, library),
    ...holsterWords(holster),
    ...(scenario.build.incarnonForm === true ? ['Swaps to Incarnon form'] : []),
  ];
  return words.length === 0 ? 'Defaults' : words.join(' · ');
};
