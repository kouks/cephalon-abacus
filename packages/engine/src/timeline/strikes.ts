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
import { partsHit } from '@/resolve/target';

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
  /** Metres from the target that the shot lands. Absent: it hits. */
  readonly missBy?: number | undefined;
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
  const { distance, aim, shot } = aimed;
  const at = shot === undefined ? {} : { shot };
  return withLinked(attack, loadout.weapon).map((fired) => ({
    built: buildAttack(loadout, fired, at),
    parts: partsHit(fired, aimed).map((struck) => ({
      ...struck,
      built: buildAttack(loadout, fired, { ...at, bodyParts: struck.part.bodyParts }),
    })),
    distance,
    reach,
    missBy: aim.missBy,
  }));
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
