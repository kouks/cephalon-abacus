import type { BuiltAttack } from '@/build/buildAttack';
import { isDeathExplosion } from '@/build/deathExplosions';

import type { EnemyDeath, Placed } from './events';
import type { Context, Fighting } from './fighting';
import { foeOf } from './foes';
import { armedNow } from './onSwitches';
import { type Handled, onBody, pulledOn } from './reached';
import { splashed } from './splash';
import type { Volley } from './volleySetup';

type Locked = { readonly enemy: number; readonly away: number };

/** The enemies alive within its range of the player, nearest first, as many as it fires at. */
const lockedBy = (context: Context, state: Fighting, { targets, range }: Volley) =>
  state.foes
    .flatMap(({ diedAt }, enemy): Locked[] => {
      if (diedAt !== undefined) return [];
      const { x, y } = foeOf(context, enemy).place;
      const away = Math.hypot(x, y);
      return away <= range ? [{ enemy, away }] : [];
    })
    .sort((one, other) => one.away - other.away)
    .slice(0, targets);

/** A missile at an enemy, on its body, as homing shots are, bursting on those around it. */
const firedAt = (
  context: Context,
  handled: Handled,
  fired: Locked & Pick<Fired, 'at' | 'volley'>,
) => {
  const { volley, enemy, away, at } = fired;
  const { fight } = foeOf(context, enemy);
  const strikes = volley.strikes.map((strike) => ({ ...onBody(strike, fight), distance: away }));
  const pull = { strikes, at, weight: 1, enemy, source: volley.source };
  return splashed(context, pulledOn(context, handled, pull), pull);
};

type Fired = { readonly at: number; readonly volley: Volley };

/** Whether a kill fills the gauge: the firing mode's, by a hit or its statuses, not the volley's. */
const fills = (volley: Volley, by: BuiltAttack | undefined) =>
  by !== undefined &&
  !isDeathExplosion(by) &&
  !volley.strikes.some(({ built }) => built.attack.id === by.attack.id);

/**
 * After a kill (BIBLE §18, ABA-645): one of the firing mode's adds to the gauge, and once it is full
 * the weapon fires its volley at the enemies alive nearest it and empties it, "even without the
 * maximum number of locked-on targets" (the Sepulcrum's page). Against one enemy it never fills, as
 * the fight ends with its kill.
 * shortcut: the volley lands as the kill comes, taking no time and no flight.
 */
export const volleyed = (
  context: Context,
  handled: Handled,
  event: Placed<EnemyDeath>,
): Handled => {
  const { volley } = armedNow(context, handled.state, event.at);
  if (volley === undefined || !fills(volley, event.by)) return handled;
  const kills = (handled.state.volleyKills ?? 0) + 1;
  const isFull = kills >= volley.kills;
  const charged: Handled = {
    ...handled,
    state: { ...handled.state, volleyKills: isFull ? 0 : kills },
  };
  if (!isFull) return charged;
  return lockedBy(context, handled.state, volley).reduce(
    (sofar, locked) => firedAt(context, sofar, { ...locked, at: event.at, volley }),
    charged,
  );
};
