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
};

const strengthWords = ({ abilityStrength = 1 }: Scenario['build']) =>
  abilityStrength === 1 ? [] : [`Strength ${formatShare(abilityStrength)}`];

const lengthWords = ({ duration }: Scenario) =>
  duration === DEFAULT_BUILDS.shared.duration ? [] : [`${formatStat(duration)} s`];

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
 * "Strength 245% · 60 s · 2 conditionals off · Roar, Eclipse +1 · Incarnon form", or "Defaults".
 */
export const conditionsSummaryOf = ({
  build,
  scenario,
  library,
  switches,
}: ConditionsSummaryOptions) => {
  const words = [
    ...strengthWords(scenario.build),
    ...lengthWords(scenario),
    ...offWords(switches, scenario.build),
    ...buffWords(build, library),
    ...(scenario.build.incarnonForm === true ? ['Incarnon form'] : []),
  ];
  return words.length === 0 ? 'Defaults' : words.join(' · ');
};
