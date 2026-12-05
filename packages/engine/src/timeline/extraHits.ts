import type { BuiltAttack } from '@/build/buildAttack';
import type { LayersLeft } from '@/resolve/applyHit';
import type { Landing } from '@/resolve/chain';
import type { TierDealt } from '@/resolve/dealtOnLayers';
import { dealtOnLayers } from '@/resolve/dealtOnLayers';
import type { Defence } from '@/resolve/defence';
import { extraAttackOf, extraLanding, weaponHitOf } from '@/resolve/extraHit';
import type { HitResult } from '@/resolve/resolveHit';
import { resolveHit } from '@/resolve/resolveHit';
import type { Roller } from '@/resolve/roller';

import { asDrawn } from './drawnTier';
import type { PelletHit } from './pellet';

/** One crit tier of a pellet's hit, how much of the pellet it is, and what it left. */
type Branch = { readonly tier: TierDealt; readonly share: number };

type Making = {
  readonly at: number;
  readonly pellet: number;
  /** The attack as built for the part, with the statuses on the enemy, and without them. */
  readonly built: BuiltAttack;
  readonly forPart: BuiltAttack;
  readonly hit: HitResult;
  readonly landing: Pick<Landing, 'target' | 'part'>;
  readonly defence: Defence;
  readonly roller: Roller;
};

type Landed = {
  readonly share: number;
  readonly left: LayersLeft;
  readonly hits: readonly PelletHit[];
};

/** The layers left for the next hit: in the shield gate's window if this one broke shields. */
const facing = (defence: Defence, left: LayersLeft): Defence => ({
  ...defence,
  left,
  gated: defence.gated === true || (defence.left.shield > 0 && left.shield <= 0),
});

/**
 * The extra hits a pellet's hit of one crit tier makes (BIBLE §13), one after another on the enemy as
 * the hit left it, each of the hit's crit tier. A hit that kills makes none (the wiki's Extra Hit page).
 * shortcut: an extra hit that rolls its own crit (Melee Duplicate) takes the hit's tier, until ABA-34.
 */
export const extrasLanded = ({ tier, share }: Branch, making: Making): Landed => {
  const weaponHit = weaponHitOf(making.hit.trace.factors);
  const landing = extraLanding(making.landing);
  return making.built.spawns.reduce<Landed>(
    (sofar, spawn) => {
      if (sofar.left.health <= 0) return sofar;
      const defence = facing(making.defence, sofar.left);
      const extra = extraAttackOf(making.built, spawn, weaponHit);
      const resolved = resolveHit(extra, { ...landing, defence, roller: making.roller });
      const all = dealtOnLayers(extra, landing, defence);
      const same = all.filter((each) => each.tier === tier.tier);
      const { hit, dealt } = asDrawn(
        { hit: resolved, dealt: all },
        new Map(same.map((each) => [each, share])),
      );
      const trace = { ...hit.trace, t: making.at, pellet: making.pellet, extraOf: spawn.source };
      const built = extraAttackOf(making.forPart, spawn, weaponHit);
      const { part } = making.landing;
      const made = {
        pellet: making.pellet,
        amount: share,
        hit: { ...hit, trace },
        dealt,
        built,
        part,
      };
      return { share, left: dealt[0]?.left ?? sofar.left, hits: [...sofar.hits, made] };
    },
    { share, left: tier.left, hits: [] },
  );
};
