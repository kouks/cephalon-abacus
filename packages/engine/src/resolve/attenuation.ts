import type { DamageType } from '@abacus/data/schema/damageType';
import type { Attenuation } from '@abacus/data/schema/enemy';

import type { BuiltAttack } from '@/build/buildAttack';
import type { EnemyStats } from '@/enemy/scaleEnemy';
import type { Factor } from '@/trace/hitTrace';

import type { TierChance } from './crit/critTiers';
import { factor } from './factors/factor';
import { mergesMultishot } from './merged';

/** A boss's cap on what one trigger pull deals, and what a shotgun's trigger counts as. */
export type Cap = { readonly perTrigger: number; readonly shotgun: number };

/** The cap at the enemy's level: a share of its max health counts its health alone (Update 40). */
export const capOf = (
  { perTrigger, shotgun = 1 }: Attenuation,
  stats: EnemyStats | undefined,
): Cap => ({
  perTrigger:
    typeof perTrigger === 'number'
      ? perTrigger
      : perTrigger.ofHealth * (stats?.health.value ?? Number.POSITIVE_INFINITY),
  shotgun,
});

/**
 * What the cap leaves of a hit of this damage, on a trigger of this many pellets: Reinhard's curve
 * over the trigger's damage, D × M ÷ (D × multishot + M) (the wiki's Hemocyte page, BIBLE §10).
 */
export const shareLeft = ({ perTrigger }: Cap, damage: number, pellets = 1): number =>
  perTrigger / (damage * pellets + perTrigger);

/**
 * The pellets a hit's trigger counts: its multishot, × the shotgun's share where the attack has more
 * than one pellet at base. A merged beam's hit is the whole trigger already.
 */
const pelletsOf = ({ attack, stats }: BuiltAttack, { shotgun }: Cap) => {
  if (mergesMultishot(attack)) return 1;
  return stats.multishot.value * (attack.multishot > 1 ? shotgun : 1);
};

type Tier = TierChance & {
  readonly total: number;
  readonly perType: ReadonlyMap<DamageType, number>;
};

const expected = (tiers: readonly Tier[]) =>
  tiers.reduce((sum, { chance, total }) => sum + chance * total, 0);

/**
 * Each crit tier with what the cap leaves of it, since the curve isn't linear, and the factor: what
 * it leaves of the expected hit. No cap: the tiers as they are, and no factor.
 */
export const attenuated = <T extends Tier>(
  built: BuiltAttack,
  cap: Cap | undefined,
  tiers: readonly T[],
): { readonly tiers: readonly T[]; readonly factors: readonly Factor[] } => {
  if (cap === undefined) return { tiers, factors: [] };
  const pellets = pelletsOf(built, cap);
  const left = tiers.map((tier) => {
    const share = shareLeft(cap, tier.total, pellets);
    const perType = new Map([...tier.perType].map(([type, damage]) => [type, damage * share]));
    return { ...tier, total: tier.total * share, perType };
  });
  const before = expected(tiers);
  return {
    tiers: left,
    factors: [factor('attenuation', before === 0 ? 1 : expected(left) / before)],
  };
};

/** A tick's factor: a tick is a damage instance of its own, a trigger of one. */
export const tickAttenuation = (cap: Cap | undefined, damage: number): readonly Factor[] =>
  cap === undefined ? [] : [factor('attenuation', shareLeft(cap, damage))];
