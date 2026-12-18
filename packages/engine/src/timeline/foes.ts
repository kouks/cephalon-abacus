import { must } from '@abacus/data/assert';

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

/** An enemy's death: the fight ends once every enemy has died. */
export const onDeath = (state: Fighting, { at, enemy }: Placed<EnemyDeath>) => {
  const after = withFoe(state, enemy, { diedAt: at });
  return { state: after, next: [], isOver: clearedAt(after.foes) !== undefined };
};
