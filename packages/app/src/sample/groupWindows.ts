import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { stepEnd } from './dealtIn';
import { foesOf, stretchesOf } from './foes';
import type { Window } from './windows';

/** "9 to 12 s". */
export const rangeWords = ({ from, until }: Range) =>
  `${formatStat(from)} to ${formatStat(until)} s`;

/**
 * Each stretch an enemy of the group was the target for, from after the shot that killed the one
 * before to after the one that killed it, so a target's window has what it took to kill it.
 */
const targetsOf = (fight: SimulationResult, library: Library) => {
  const { group } = fight.timeline;
  if (group === undefined) return [];
  const foes = foesOf(group, library);
  return stretchesOf(group, fight.lasted).flatMap((stretch, index): readonly Window[] => {
    const foe = foes[stretch.enemy];
    const from = index === 0 ? 0 : stepEnd(stretch.range.from, fight);
    const range = { from, until: stepEnd(stretch.range.until, fight) };
    if (foe === undefined || range.until <= range.from) return [];
    return [{ id: `target-${String(index + 1)}`, label: foe.name, range, foe }];
  });
};

const under = (section: string, windows: readonly Window[]) =>
  windows.map((each) => ({
    ...each,
    section,
    ...(each.range && { detail: rangeWords(each.range) }),
  }));

type Others = Readonly<Record<'magazines' | 'forms', readonly Window[]>> & {
  readonly whole: Window;
};

/** The windows of a battle group's run, under their headings, each with its times: its targets last (ABA-599). */
export const groupWindowsOf = (
  fight: SimulationResult,
  library: Library,
  { whole, magazines, forms }: Others,
): readonly Window[] => [
  { ...whole, detail: `${formatStat(fight.lasted)} s` },
  ...under('Magazines', magazines),
  ...under('Incarnon form', forms),
  ...under('Targets', targetsOf(fight, library)),
];
