import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { buildAttack } from '@/build/buildAttack';
import type { Loadout } from '@/build/loadout';
import { withLinked } from '@/metrics/firingModes';
import type { BuiltAttack } from '@/build/buildAttack';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { AimedPart, Target } from '@/resolve/target';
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
