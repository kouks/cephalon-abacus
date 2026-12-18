import { must } from '@abacus/data/assert';

import { nextTarget } from '@/group/targeting';

import type { EnemyDeath, Placed, TimelineEvent } from './events';
import type { Foe, FoeNow } from './foe';
import type { Fighting, Setup } from './fighting';

/** An enemy of the fight as it starts, by its place among them. */
export const foeOf = ({ foes }: Pick<Setup, 'foes'>, index: number): Foe =>
  must(foes[index], `The fight has an enemy ${String(index)}`);

/** An enemy of the fight as it stands, by its place among them. */
export const foeNow = ({ foes }: Fighting, index: number): FoeNow =>
  must(foes[index], `The fight has an enemy ${String(index)}`);

/** The target as it stands. */
export const targetNow = (state: Fighting) => foeNow(state, state.target).enemy;

/** The fight with one of its enemies as it now is. */
export const withFoe = (state: Fighting, index: number, change: Partial<FoeNow>): Fighting => ({
  ...state,
  foes: state.foes.map((foe, each) => (each === index ? { ...foe, ...change } : foe)),
});

/** The enemy an event happens to: the one it names, or the target. */
export const enemyOf = (event: TimelineEvent, { target }: Fighting): number =>
  'enemy' in event ? event.enemy : target;

/** When the last of the fight's enemies died, once they all have. Absent: some live on. */
export const clearedAt = (foes: readonly FoeNow[]): number | undefined => {
  const deaths = foes.flatMap(({ diedAt }) => (diedAt === undefined ? [] : [diedAt]));
  return deaths.length === foes.length ? Math.max(...deaths) : undefined;
};

type Grouped = Pick<Setup, 'foes' | 'group'>;

/** The enemy to take next, of those alive (BIBLE §18): the first, where the fight has no group. */
const nextOf = ({ foes, group }: Grouped, now: readonly FoeNow[]): number => {
  if (group === undefined) return 0;
  const candidates = foes.map(({ place, role }, index) => {
    const isAlive = now[index]?.diedAt === undefined;
    return { place, role, isAlive };
  });
  return nextTarget(candidates, group.targeting) ?? 0;
};

/** The enemy a fight takes first (BIBLE §18). */
export const firstTarget = (setup: Grouped): number => nextOf(setup, []);

/**
 * An enemy's death (BIBLE §18): the fight ends once every enemy has died, and otherwise it counts as
 * a kill, and the target's brings the next, which the weapon fires at once the retarget time is up.
 */
export const onDeath = (setup: Grouped, state: Fighting, { at, enemy }: Placed<EnemyDeath>) => {
  const after = withFoe(state, enemy, { diedAt: at });
  if (clearedAt(after.foes) !== undefined) return { state: after, next: [], isOver: true };
  const next: readonly TimelineEvent[] = [{ kind: 'kill', at }];
  if (enemy !== state.target) return { state: after, next };
  const readyAt = at + (setup.group?.retarget ?? 0);
  return { state: { ...after, target: nextOf(setup, after.foes), readyAt }, next };
};
