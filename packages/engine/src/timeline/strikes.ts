import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { buildAttack } from '@/build/buildAttack';
import type { Loadout } from '@/build/loadout';
import { withLinked } from '@/metrics/firingModes';
import type { BuiltAttack } from '@/build/buildAttack';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { Roller } from '@/resolve/roller';
import type { AimedPart, Target } from '@/resolve/target';
import type { Factor } from '@/trace/hitTrace';
import { blastRadius } from '@/resolve/factors/landingFactor';
import { partsHit } from '@/resolve/partsHit';

/** A part aimed at, with the attack built for what it counts as: some bonuses need a weak point. */
export type StruckPart = AimedPart & { readonly built: BuiltAttack };

/** An attack's pellets on the parts aimed at: a direct hit, or its explosion. */
export type Strike = {
  /** What doesn't depend on the part: its pellets, and how long its procs last. */
  readonly built: BuiltAttack;
  readonly parts: readonly StruckPart[];
  readonly distance: number;
  /** How far the shot goes that sets this attack off. Absent: the attack is the shot. */
  readonly reach?: ModdedStat | undefined;
  /**
   * How much of it reaches an enemy past its target: follow-through's share of a swing, or a beam
   * chain's (BIBLE §18). Absent: all of it.
   */
  readonly passed?: Factor | undefined;
};

export type Aimed = Pick<Scenario, 'aim' | 'distance'> & { readonly target: Target };

/**
 * What one shot of a firing mode strikes, as `evaluate` has it (BIBLE §9): the shot, then what it
 * sets off, each built for every part it hits, at the shot's range and where it lands.
 */
export const strikesOf = (
  loadout: Loadout,
  attack: Attack,
  aimed: Aimed & { readonly shot?: number },
): readonly Strike[] => {
  const reach = buildAttack(loadout, attack).stats.range;
  const { distance, shot } = aimed;
  const at = shot === undefined ? {} : { shot };
  return withLinked(attack, loadout.weapon).map((fired) => ({
    built: buildAttack(loadout, fired, at),
    parts: partsHit(fired, {
      ...aimed,
      onHead: () => buildAttack(loadout, fired, { ...at, bodyParts: ['head'] }),
    }).map((struck) => ({
      ...struck,
      built: buildAttack(loadout, fired, { ...at, bodyParts: struck.part.bodyParts }),
    })),
    distance,
    reach,
  }));
};

/** How much of a strike lands how many metres off its target: at 0, what hits it (BIBLE §18). */
export const landingsOf = ({ parts }: Strike): ReadonlyMap<number, number> => {
  const shares = new Map<number, number>();
  for (const { share, missBy = 0 } of parts) shares.set(missBy, (shares.get(missBy) ?? 0) + share);
  return shares;
};

/** Below this, the parts' shares add up to 1, as an aim's do. */
const WHOLE = 1e-9;

/**
 * How much of a pellet lands on each part, as the roller picks them: shares short of 1 land nowhere
 * with the rest, as a headshot's explosion does on a body shot (ABA-458).
 */
export const partsPicked = (roller: Roller, parts: readonly StruckPart[], weight: number) => {
  const missed = 1 - parts.reduce((sum, { share }) => sum + share, 0);
  const weights = new Map<StruckPart | undefined, number>(parts.map((each) => [each, each.share]));
  if (missed > WHOLE) weights.set(undefined, missed);
  const picked = [...roller.pick(weights, weight)];
  return new Map(
    picked.flatMap(([part, amount]) => (part === undefined ? [] : [[part, amount] as const])),
  );
};

/** How much of a pellet, as picked, lands where it deals damage: all of it, but for what misses. */
export const landedShare = (picked: ReadonlyMap<StruckPart, number>, weight: number) => {
  const reaching = [...picked].filter(
    ([{ missBy = 0, built }]) => missBy <= blastRadius(built.stats),
  );
  const landed = reaching.reduce((sum, [, amount]) => sum + amount, 0) / weight;
  return 1 - landed < WHOLE ? 1 : landed;
};

const uncleared = (built: BuiltAttack): BuiltAttack => ({
  ...built,
  spawns: built.spawns.filter(({ clearedByReload }) => clearedByReload !== true),
});

/** The strikes once the weapon has reloaded: without the extra hits a reload clears (Resupply). */
export const afterReload = (strikes: readonly Strike[]): readonly Strike[] =>
  strikes.map((strike) => ({
    ...strike,
    built: uncleared(strike.built),
    parts: strike.parts.map((part) => ({ ...part, built: uncleared(part.built) })),
  }));
