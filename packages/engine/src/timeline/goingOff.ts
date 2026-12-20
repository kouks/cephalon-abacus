import type { Placed, TimelineEvent } from './events';
import type { Explosion } from './explosion';
import type { Context, Fighting } from './fighting';
import { foeNow } from './foes';
import { pierced } from './pierce';
import { type Handled, pulledOn } from './reached';
import { splashed } from './splash';

const attackOf = ({ strikes }: Explosion) => strikes[0]?.built.attack;

/** Whether it lies along the ground it went over, whoever of those on it has died (ABA-466). */
const isTrail = (event: Explosion) => attackOf(event)?.throughBodies === 'all';

/**
 * What a shot set off against its enemy as it is then, at the strikes its shot built (ABA-412), on
 * the others within its radius, and on those a hit that doesn't explode goes through to, as its shot
 * did: where its enemy has died, on the others alone.
 */
const goingOff = (context: Context, state: Fighting, event: Placed<Explosion>): Handled => {
  const isGone = foeNow(state, event.enemy).diedAt !== undefined;
  const here = { state, next: [] };
  const landed = splashed(context, isGone ? here : pulledOn(context, here, event), event);
  return isGone && !isTrail(event) ? landed : pierced(context, landed, event);
};

/** A delayed explosion, or a later hit of an attack that repeats: nothing if a later shot ended it. */
export const onExplosion = (
  context: Context,
  state: Fighting,
  event: Placed<Explosion>,
): Handled =>
  attackOf(event)?.untilNextShot === true && state.out?.[0]?.firedAt !== event.firedAt
    ? { state, next: [] }
    : goingOff(context, state, event);

/** What firing again sets off: what the last shot left out that goes off once, if it still hasn't. */
export const setOffNow = (context: Context, state: Fighting, at: number): Handled =>
  (state.out ?? [])
    .filter((event) => event.at > at && attackOf(event)?.repeats === undefined)
    .reduce<Handled>(
      (sofar, event) => {
        const after = goingOff(context, sofar.state, { ...event, at });
        return { state: after.state, next: [...sofar.next, ...after.next] };
      },
      { state, next: [] },
    );

/** What a shot leaves out until the next. Nothing: as most weapons, or the last shot's. */
export const outOf = (next: readonly TimelineEvent[]): Pick<Fighting, 'out'> => {
  const out = next.flatMap((event) =>
    event.kind === 'explosion' && attackOf(event)?.untilNextShot === true ? [event] : [],
  );
  return out.length === 0 ? {} : { out };
};
