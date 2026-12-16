import type { Library } from '@abacus/data/load/library';
import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';

import { readerOf, type Stat, statsOf } from './playerStats';

/** Room for floating point: 4.2 / 0.3 is 14.000000000000002 steps, which is 14. */
const SLACK = 1e-9;

const whole = (amount: number) => Math.ceil(amount - SLACK);

/**
 * The least of the stat that gives the effect its most: past `over`, in whole steps of `per`, up
 * to `max` (BIBLE §13). 0 where it has no most.
 * shortcut: the values at max rank, as the fields' words read them; a lower rank needs more.
 */
const mostAt = ({ value: shape }: Effect) => {
  if (typeof shape === 'number' || shape.max === undefined) return 0;
  const { value, power = 1, over = 0, per, max } = shape;
  const past = per === undefined ? max / value : whole(max / value) * per;
  return whole((past + over) ** (1 / power));
};

/** The most any of the modules needs of the stat. */
const mostOf = (modules: readonly Module[], stat: Stat) =>
  Math.max(
    0,
    ...modules.map((module) => {
      const effect = readerOf(module, stat);
      return effect === undefined ? 0 : mostAt(effect);
    }),
  );

/** What maxes every module's bonus; the energy is the max, as a fight has the Warframe at it. */
const defaultsOf = (modules: readonly Module[], player: Player): Player => {
  const maxEnergy =
    player.maxEnergy ??
    Math.max(mostOf(modules, 'maxEnergy'), mostOf(modules, 'energy'), player.energy ?? 0);
  return {
    health: mostOf(modules, 'health'),
    armor: mostOf(modules, 'armor'),
    shields: mostOf(modules, 'shields'),
    energy: maxEnergy,
    maxEnergy,
  };
};

/**
 * The build with each stat its modules read and it hasn't set at what maxes their bonus (ABA-338):
 * 1,500 armor for Primary Bulwark, 1,000 energy for Primary Overcharge. The energy is the max, which
 * the Warframe tab's Energy is, so a module that reads either gets both (ABA-356). Overshields stay
 * unset, as Melee Retaliation's shields reach its most alone. Itself where nothing is unset, or
 * the library is still loading.
 */
export const withPlayerDefaults = (
  build: Scenario['build'],
  library: Library | undefined,
): Scenario['build'] => {
  if (library === undefined) return build;
  const modules = build.modules.flatMap(({ moduleId }) => library.modules.get(moduleId) ?? []);
  const player = build.player ?? {};
  const read = new Set(modules.flatMap(statsOf));
  if (read.has('energy') || read.has('maxEnergy')) read.add('energy').add('maxEnergy');
  const unset = [...read].filter((stat) => stat !== 'overshields' && player[stat] === undefined);
  if (unset.length === 0) return build;
  const defaults = defaultsOf(modules, player);
  const filled = Object.fromEntries(unset.map((stat) => [stat, defaults[stat] ?? 0]));
  return { ...build, player: { ...player, ...filled } };
};
