import { isDeathExplosion } from '@/build/deathExplosions';
import { bodyOf } from '@/resolve/target';

import { burstsAt } from './burst';
import { cloudsOf } from './cloud';
import type { EnemyDeath, Placed } from './events';
import { placedOn } from './events';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf, onDeath } from './foes';
import { burstsOf } from './fuse';
import { armedNow } from './onSwitches';
import type { Handled } from './reached';
import { splashed } from './splash';
import { volleyed } from './volley';

/**
 * An enemy the weapon killed exploding on those around it, as its mod says (BIBLE §18, ABA-640):
 * Acid Shells', or leaving a cloud that lasts, Contagion Cloud's (ABA-642). One that such an
 * explosion or cloud killed, or its extra hits' statuses, doesn't.
 */
const exploded = (context: Context, handled: Handled, { at, enemy, by }: Placed<EnemyDeath>) => {
  if (by === undefined || isDeathExplosion(by)) return handled;
  const { health, fight } = foeOf(context, enemy);
  const { explosionsOf } = armedNow(context, handled.state, at);
  return (explosionsOf?.(health) ?? []).reduce((sofar, { source, built }) => {
    const parts = [{ part: bodyOf(fight.target), share: 1, built }];
    const strikes = [{ built, parts, distance: 0 }];
    const burst = { strikes, at, weight: 1, enemy, source, isQuiet: true };
    const { state, next } = splashed(context, sofar, burst);
    return { state, next: [...next, ...placedOn(enemy, cloudsOf({ strikes, at, source }))] };
  }, handled);
};

/**
 * An enemy's death: the stacks on it that go off as it dies burst on the others (BIBLE §8), it
 * explodes, where a mod makes it, and it charges a volley, where the weapon fires one.
 */
export const onDying = (context: Context, state: Fighting, event: Placed<EnemyDeath>) => {
  const died = onDeath(context, state, event);
  if (died.isOver === true) return died;
  const { at, enemy } = event;
  const bursts = burstsAt(context, burstsOf({ ...foeNow(state, enemy).enemy, at }), at);
  const next = [...died.next, ...placedOn(enemy, bursts)];
  return volleyed(context, exploded(context, { state: died.state, next }, event), event);
};
