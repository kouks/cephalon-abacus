import type { BuiltAttack } from '@/build/buildAttack';
import type { Spawn } from '@/build/spawns';
import type { LayersLeft } from '@/resolve/applyHit';
import type { Landing } from '@/resolve/chain';
import { isSameTier } from '@/resolve/crit/critTiers';
import type { TierDealt } from '@/resolve/dealtOnLayers';
import { dealtOnLayers } from '@/resolve/dealtOnLayers';
import type { Defence } from '@/resolve/defence';
import { extraAttackOf } from '@/resolve/extraAttack';
import { extraTraceOf, landingOf, procsOf, weaponHitOf } from '@/resolve/extraHit';
import { spawnsOf } from '@/resolve/hookHits';
import type { HitResult } from '@/resolve/resolveHit';
import { resolveHit } from '@/resolve/resolveHit';
import type { Roller } from '@/resolve/roller';

import { leftAfter } from './broken';
import { asDrawn, critDrawn } from './drawnTier';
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
  /** Where the hit landed, which a copy of it lands as well. */
  readonly landing: Landing;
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
 * How much of the branch makes it: all, its chance of it (Thunderbolt), a yellow crit's chance of it
 * (Melee Duplicate), or one for each proc of its status the hit inflicts (Cascadia Empowered).
 */
const madeOf = ({ onCrit, onProc, chance }: Spawn, { tier }: Branch, { roller, hit }: Making) => {
  if (onProc !== undefined) return procsOf(hit, onProc);
  if (onCrit === undefined) return chance === undefined ? 1 : roller.count(chance);
  return tier.tier === 1 ? roller.count(onCrit) : 0;
};

type Picking = { readonly roller: Roller; readonly times: number };

/**
 * Its crit tier: the hit's, its own as the roller picks it (Melee Duplicate's, the wiki), or white,
 * whatever the hit's, for a flat one, which can't crit (`extraAttackOf`).
 */
const tiersOf = (
  spawn: Spawn,
  all: readonly TierDealt[],
  { tier, roller, times }: Picking & Branch,
) => {
  if (spawn.critRule === 'independent') {
    return roller.pick(new Map(all.map((each) => [each, each.chance])), times);
  }
  const own = spawn.flat === undefined ? all.filter((each) => isSameTier(each, tier)) : all;
  return new Map(own.map((each) => [each, times * (spawn.flat === undefined ? 1 : each.chance)]));
};

type Spawning = { readonly branch: Branch; readonly making: Making; readonly weaponHit: number };

/** One spawn's extra hit on the enemy as the hits before it left it, as much of it as is made. */
const landOne = (sofar: Landed, spawn: Spawn, { branch, making, weaponHit }: Spawning): Landed => {
  const { roller } = making;
  const likely = madeOf(spawn, branch, making);
  if (sofar.left.health <= 0 || likely <= 0) return sofar;
  const times = sofar.share * likely;
  const landing = landingOf(spawn, making.landing);
  const defence = facing(making.defence, sofar.left);
  const extra = extraAttackOf(making.built, spawn, weaponHit);
  const all = dealtOnLayers(extra, landing, defence);
  const picked = tiersOf(spawn, all, { ...branch, roller, times });
  const resolved = resolveHit(extra, { ...landing, defence, roller, crit: critDrawn(picked) });
  const { hit, dealt } = asDrawn({ hit: resolved, dealt: all }, picked);
  const by = extraTraceOf(spawn, making.hit.trace.factors);
  const trace = { ...hit.trace, t: making.at, pellet: making.pellet, ...by };
  const built = extraAttackOf(making.forPart, spawn, weaponHit);
  const { part } = making.landing;
  const made = { pellet: making.pellet, amount: times, hit: { ...hit, trace }, dealt, built, part };
  const left = leftAfter(
    sofar.left,
    dealt.map((each) => [likely * each.chance, each.left] as const),
  );
  return { ...sofar, left, hits: [...sofar.hits, made] };
};

/**
 * The extra hits a pellet's hit of one crit tier makes (BIBLE §13), one after another on the enemy as
 * the hit left it. Each is of the hit's crit tier, or rolls its own (Melee Duplicate's copy), and one
 * that only a yellow crit makes comes as likely as its chance. A hit that kills makes none (the
 * wiki's Extra Hit page). In expected value, what one leaves is a mix of its tiers and of not being
 * made.
 */
export const extrasLanded = (branch: Branch, making: Making): Landed => {
  const weaponHit = weaponHitOf(making.hit.trace.factors);
  return spawnsOf(making.built, making.hit).reduce<Landed>(
    (sofar, spawn) => landOne(sofar, spawn, { branch, making, weaponHit }),
    { share: branch.share, left: branch.tier.left, hits: [] },
  );
};
