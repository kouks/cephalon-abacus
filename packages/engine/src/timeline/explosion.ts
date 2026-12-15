import type { Strike } from './strikes';

/**
 * An explosion that goes off a while after the shot that sets it off, at the stats that shot fired
 * at: Kompressa's, 0.7 s after its bubble (Pavel, ABA-412). Its pellets come after its shot's.
 */
export type Explosion = {
  readonly kind: 'explosion';
  readonly at: number;
  readonly weight: number;
  readonly firedAt: number;
  readonly firstPellet: number;
  readonly strikes: readonly Strike[];
};

const isDelayed = ({ built }: Strike) => built.attack.explosionDelay !== undefined;

/** A shot's strikes that land as it fires. */
export const strikingNow = (strikes: readonly Strike[]) =>
  strikes.filter((strike) => !isDelayed(strike));

type Fired = { readonly at: number; readonly weight: number; readonly pellets: number };

/**
 * A shot's delayed strikes, each going off its delay after it.
 * shortcut: two delayed strikes of one shot number their pellets alike (Tysis's ticks), which only
 * labels them, as each is an event of its own; count them on if a pellet's number ever matters.
 */
export const explosionsOf = (strikes: readonly Strike[], shot: Fired): readonly Explosion[] =>
  strikes.filter(isDelayed).map((strike) => ({
    kind: 'explosion',
    at: shot.at + (strike.built.attack.explosionDelay ?? 0),
    weight: shot.weight,
    firedAt: shot.at,
    firstPellet: shot.pellets,
    strikes: [strike],
  }));
