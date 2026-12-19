import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import type { Range } from '@/graphs/time';
import { defined } from '@/ui/props';

import { debuffLanesOf } from './debuffLanes';
import { enemyLanesOf, statusesOnOf } from './enemyLanes';
import { buffLanesOf, weaponLaneOf } from './lanes';
import { linesOf } from './lines';
import type { Lanes } from './reading';

/** The timeline's groups of rows, in order, and what each is empty without: a gun's weapon. */
export const GROUPS = [
  { id: 'weapon', label: 'Weapon', empty: 'The run fired no shot' },
  { id: 'enemies', label: 'Enemies', empty: 'The run has one enemy' },
  { id: 'buffs', label: 'Buffs', empty: 'No buff earned stacks in this run' },
  { id: 'debuffs', label: 'Enemy debuffs', empty: 'No status was on the enemy' },
  { id: 'layers', label: 'Layers', empty: 'The run kept no layers' },
] as const;

export type Group = (typeof GROUPS)[number]['id'];

/** The groups on to start with: Layers is the Graphs view's too. */
export const DEFAULT_GROUPS: readonly Group[] = ['weapon', 'enemies', 'buffs', 'debuffs'];

/** A melee weapon's combo counter, a lane under the weapon's (ABA-385); none where it has no counter. */
const comboLaneOf = (fight: SimulationResult, { comboMost }: AttackWords) => {
  const [line] = linesOf(fight, ['combo']);
  return line && { ...line, isDashed: false, comboMost };
};

/** Tennokai opportunities, a lane under the combo counter's (ABA-430); none where the run plays none. */
const tennokaiLaneOf = (fight: SimulationResult) => {
  const [line] = linesOf(fight, ['tennokai']);
  return line && { ...line, isDashed: false };
};

type Showing = {
  readonly weapon: string;
  readonly window?: Range | undefined;
  readonly words: AttackWords;
  /** The enemy of a battle group whose statuses are shown: the target's where absent (ABA-602). */
  readonly pinned?: number | undefined;
};

/** Every group's lanes: the weapon, its combo counter and Tennokai, a battle group's enemies, each buff that earns stacks, each status, each layer. */
export const lanesOf = (
  fight: SimulationResult,
  library: Library,
  { weapon, window, words, pinned }: Showing,
) => ({
  weapon: weaponLaneOf(fight, weapon, words),
  combo: comboLaneOf(fight, words),
  tennokai: tennokaiLaneOf(fight),
  enemies: enemyLanesOf(fight, library),
  buffs: buffLanesOf(fight),
  statusesOn: statusesOnOf(fight, library, pinned),
  debuffs: debuffLanesOf(fight, library, { window, pinned }),
  layers: linesOf(fight, ['overguard', 'shield', 'armor', 'health']).map((line) => ({
    ...line,
    isDashed: false,
  })),
});

type All = ReturnType<typeof lanesOf>;

/** How many rows a group has: the weapon's one once it has fired, its combo counter's and Tennokai's. */
export const countOf = (lanes: All, group: Group) => {
  if (group === 'enemies') return lanes.enemies?.rows.length ?? 0;
  if (group !== 'weapon') return lanes[group].length;
  const fired = lanes.weapon.magazines.some(({ shots }) => shots.length > 0) ? 1 : 0;
  return fired + [lanes.combo, lanes.tennokai].filter((lane) => lane !== undefined).length;
};

/** The lanes of the groups on, and none of those off. */
export const shownLanes = (lanes: All, groups: readonly Group[]): Lanes => {
  const { weapon, combo, tennokai, enemies, buffs, debuffs, statusesOn, layers } = lanes;
  return {
    ...(groups.includes('weapon') && defined({ weapon, combo, tennokai })),
    ...(groups.includes('enemies') && defined({ enemies })),
    ...(groups.includes('buffs') && { buffs }),
    ...(groups.includes('debuffs') && defined({ debuffs, statusesOn })),
    ...(groups.includes('layers') && { layers }),
  };
};

/** How many rows the groups on show: the Timeline tab's count. */
export const rowsShown = (lanes: All, groups: readonly Group[]) =>
  groups.reduce((sum, group) => sum + countOf(lanes, group), 0);
