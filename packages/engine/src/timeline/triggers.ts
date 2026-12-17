import type { Library } from '@abacus/data/load/library';
import type { Trigger } from '@abacus/data/schema/condition';
import type { BodyPart } from '@abacus/data/schema/effect';

import { isHeavy } from '@/build/combo';

import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { HitResult } from '@/resolve/resolveHit';
import type { Roller } from '@/resolve/roller';

import type { EnemyState } from './enemyState';
import { isShot, type TimelineEvent } from './events';
import { gateShare } from './gate';
import type { PelletHit } from './pellet';
import type { Met } from './switches';

type Counts = readonly (readonly [Trigger, number])[];

/** How likely a hit is to be of a crit tier or past it: 1 is a crit, 2 an orange one. */
const tierShare = ({ tiers }: HitResult, least: number) =>
  tiers.reduce((sum, { tier, chance }) => (tier >= least ? sum + chance : sum), 0);

const critShare = (hit: HitResult) => tierShare(hit, 1);

/**
 * How likely a hit is to proc nothing: 1 − its procs in expected value, as its procs are one sure
 * proc a whole 100% of status chance and one more as likely as the rest, and forced ones are sure.
 */
const noProcShare = ({ trace }: HitResult) =>
  Math.max(1 - trace.procs.reduce((sum, { count }) => sum + count, 0), 0);

/** A status meets `onStatus:<type>` of each damage type that procs it. */
const statusTriggers = (status: string, { damageTypes }: Pick<Library, 'damageTypes'>) =>
  [...damageTypes.values()]
    .filter(({ proc }) => proc === status)
    .map(({ id }) => `onStatus:${id}` as const);

const hitCounts = (
  { hit, part, amount }: PelletHit,
  library: Pick<Library, 'damageTypes'>,
): Counts => {
  const on = (bodyPart: BodyPart) => (part.bodyParts.includes(bodyPart) ? amount : 0);
  return [
    ['onHeadshot', on('head')],
    ['onWeakPointHit', on('weakPoint')],
    ['onCrit', amount * critShare(hit)],
    ['onPlainHit', amount * (1 - critShare(hit)) * noProcShare(hit)],
    ['onStatus', amount * hit.trace.procs.reduce((sum, { count }) => sum + count, 0)],
    ...hit.trace.procs.flatMap(({ status, count }) =>
      statusTriggers(status, library).map((trigger) => [trigger, amount * count] as const),
    ),
  ];
};

/** A hit of the weapon's own that gets to the enemy: the extra hits a module makes meet none. */
export const isOwn = ({ hit }: PelletHit) =>
  hit.trace.extraOf === undefined && reachesTarget(hit.trace.factors);

/** A melee weapon's hit of an attack that isn't heavy or a slam (Melee Animosity's page). */
const isNormalMelee = ({ built }: PelletHit) =>
  built.combo !== undefined &&
  !isHeavy(built.attack) &&
  built.attack.flags?.includes('slam') !== true;

/** A shot that's a normal melee attack meets `onNormalMeleeHit` once, however many hits it makes. */
const normalMeleeHit = ({ event, hits }: Pick<Happened, 'event' | 'hits'>) =>
  event.kind === 'fire' && hits.filter(isOwn).some(isNormalMelee) ? event.weight : 0;

const isProjectile = ({ built }: PelletHit) => built.attack.shotType === 'projectile';

const amountOf = (hits: readonly PelletHit[]) => hits.reduce((sum, { amount }) => sum + amount, 0);

/**
 * A shot meets `onHit` once, a projectile's pellets once each (Secondary Enervate's page), and
 * `onBigCrit` as likely as one of its hits is an orange crit or more, once however many. A delayed
 * explosion is a shot of its own (ABA-412).
 * shortcut: a shot's big crits count as many as they are expected, up to one; exact with one pellet.
 */
const shotHits = ({ event, hits }: Pick<Happened, 'event' | 'hits'>): Counts => {
  const own = hits.filter(isOwn);
  if (!isShot(event) || own.length === 0) return [];
  const projectiles = amountOf(own.filter(isProjectile));
  const others = own.some((hit) => !isProjectile(hit)) ? event.weight : 0;
  const big = own.reduce((sum, { hit, amount }) => sum + amount * tierShare(hit, 2), 0);
  return [
    ['onHit', projectiles + others],
    ['onBigCrit', Math.min(big, event.weight)],
  ];
};

/** How likely an event broke shields: the shield gate's window it opened, less what was open. */
const shieldsBroken = (before: EnemyState, after: EnemyState, at: number) =>
  after.gate === undefined || after.gate === before.gate
    ? 0
    : after.gate.share - gateShare({ ...before, at });

const tally = (counts: Counts): Met => {
  const met = new Map<Trigger, number>();
  for (const [trigger, times] of counts) {
    if (times > 0) met.set(trigger, (met.get(trigger) ?? 0) + times);
  }
  return met;
};

/** What happened at a moment: the event, the enemy before and after it, and the hits it made. */
export type Happened = {
  readonly event: TimelineEvent;
  readonly before: EnemyState;
  readonly after: EnemyState;
  readonly hits: readonly PelletHit[];
};

type Reading = {
  readonly library: Pick<Library, 'damageTypes'>;
  readonly roller: Roller;
  /** How much of a kill elsewhere is on a weak point: as much as the shots aim at one. */
  readonly weakPoint: number;
  /** The build casts a module in place of each reload, which isn't one (Blood Forge's page). */
  readonly castsToReload?: boolean;
};

/** A reload's end, not a cast's (ABA-543), and from empty, as every fight's is (ABA-484). */
const reloadMet = ({ kind }: TimelineEvent, { castsToReload }: Reading) =>
  kind === 'reloadEnd' && castsToReload !== true
    ? [['onReload', 1] as const, ['onReloadFromEmpty', 1] as const]
    : [];

/**
 * The triggers an event met (BIBLE §13): each hit's headshot, weak point hit, crit and procs, and
 * that it did neither (crits and procs are rolled apart), as likely as each; a normal melee attack
 * that hits; a shot that hits, and one with a big crit; a break of the enemy's shields, by a hit or
 * a tick; the end of a reload but one a cast took the place of; a cast; and a kill elsewhere, on a
 * weak point as often as the shots aim at one.
 */
export const metAt = ({ event, before, after, hits }: Happened, reading: Reading): Met =>
  tally([
    ...hits.filter(isOwn).flatMap((hit) => hitCounts(hit, reading.library)),
    ['onNormalMeleeHit', normalMeleeHit({ event, hits })],
    ...shotHits({ event, hits }),
    ['onShieldBreak', shieldsBroken(before, after, event.at)],
    ...reloadMet(event, reading),
    ...(event.kind === 'cast' ? [['onAbilityCast', 1] as const] : []),
    ...(event.kind === 'kill'
      ? [
          ['onKill', 1] as const,
          ['onWeakPointKill', reading.roller.count(reading.weakPoint)] as const,
        ]
      : []),
  ]);
