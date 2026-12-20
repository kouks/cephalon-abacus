import type { Library } from '@abacus/data/load/library';
import type { GroupEnemy, SimulationResult } from '@abacus/engine';

import { formatShare, formatShort, formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { inSteps } from './dealtIn';
import { type Context, type LogRow, nameOf, row } from './eventRows';
import { type Foe, foesOf } from './foes';
import { stacksAt } from './lines';

/** The share of an enemy's layers left once a moment is over, of what it started with: a shot may land at 0 s. */
export const leftAt = ({ layers }: Pick<GroupEnemy, 'layers'>, t: number) => {
  const all = Object.values(layers);
  const full = all.reduce((sum, [first]) => sum + (first?.value ?? 0), 0);
  return full === 0 ? 0 : all.reduce((sum, steps) => sum + stacksAt(steps, t), 0) / full;
};

/** "hit", or a status's tick: "Ignite tick". */
export const blowOf = ({ killedBy }: GroupEnemy, library: Library) =>
  killedBy?.kind === 'tick' ? `${nameOf(library, killedBy.status)} tick` : 'hit';

/** The same with its article: "a hit", "an Ignite tick". */
export const blowWords = (enemy: GroupEnemy, library: Library) => {
  const blow = blowOf(enemy, library);
  return `${/^[AEIOU]/.test(blow) ? 'an' : 'a'} ${blow}`;
};

/** An enemy of the group, its name, and when it became the target or died. */
type Of = { readonly enemy: GroupEnemy; readonly foe: Foe; readonly t: number };

/** "By a hit · the target for 4.9 s", or "never the target". */
const killWords = ({ enemy, foe, t }: Of, library: Library) => {
  const target = foe.isHollow
    ? 'never the target'
    : `the target for ${formatStat(t - (enemy.targetedAt ?? t))} s`;
  return `By ${blowWords(enemy, library)} · ${target}`;
};

type Targeting = { readonly isFirst: boolean; readonly moves: boolean };

/** "12.5 m away · 40% of its health left", without the distance where a melee player moves up (ABA-620). */
const newTarget = ({ enemy, foe, t }: Of, { isFirst, moves }: Targeting) => {
  const left = `${formatShare(isFirst ? 1 : leftAt(enemy, t))} of its health left`;
  return {
    // The first is the target before the first shot; the next come after the kill.
    order: isFirst ? -1 : 7,
    label: 'New target',
    what: moves ? left : `${formatStat(foe.distance)} m away · ${left}`,
  };
};

const kill = (of: Of, library: Library) => ({
  // After the shot or the tick that killed it, before what the kill earns.
  order: of.enemy.killedBy?.kind === 'tick' ? 4.5 : 1.5,
  label: 'Kill',
  what: killWords(of, library),
  damage: formatShort(of.enemy.taken.asTarget + of.enemy.taken.splash),
});

/** The new targets and the kills among the run's events, each with its enemy. */
const namedIn = ({ timeline: { events } }: SimulationResult) =>
  events.flatMap((event, index) =>
    (event.kind === 'target' || event.kind === 'kill') && event.enemy !== undefined
      ? [{ id: `${event.kind}-${String(index)}`, kind: event.kind, t: event.t, at: event.enemy }]
      : [],
  );

/** Each new target and each kill of a group in the range, by the enemy's name (ABA-599). */
export const targetRows = ({ fight, library }: Context, range: Range): readonly LogRow[] => {
  const { group } = fight.timeline;
  if (group === undefined) return [];
  const foes = foesOf(group, library);
  const first = group.target[0]?.value;
  return namedIn(fight)
    .filter(({ t }) => inSteps(t, range, fight))
    .flatMap(({ id, kind, t, at }) => {
      const [enemy, foe] = [group.enemies[at], foes[at]];
      const isNever = foe?.isHollow === true && kind === 'target';
      if (enemy === undefined || foe === undefined || isNever) return [];
      const of = { enemy, foe, t };
      const targeting = { isFirst: at === first, moves: group.beside !== undefined };
      const happened = kind === 'target' ? newTarget(of, targeting) : kill(of, library);
      return [row({ id, kind: 'targets', t, foe, stacks: [], ...happened })];
    });
};
