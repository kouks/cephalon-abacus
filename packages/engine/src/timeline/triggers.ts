import type { Library } from '@abacus/data/load/library';
import type { Trigger } from '@abacus/data/schema/condition';
import type { BodyPart } from '@abacus/data/schema/effect';

import { isHeavy } from '@/build/combo';

import type { HitResult } from '@/resolve/resolveHit';
import type { Roller } from '@/resolve/roller';

import type { EnemyState } from './enemyState';
import type { TimelineEvent } from './events';
import { gateShare } from './gate';
import { anyOf, isOwn, tierShare } from './ownHits';
import type { PelletHit } from './pellet';
import { electrifiedHits, shotCounts } from './shotCounts';
import { type HitOn, shotHits } from './shotHits';
import type { Met } from './switches';

type Counts = readonly (readonly [Trigger, number])[];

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
  { hit, part, amount, built }: PelletHit,
  library: Pick<Library, 'damageTypes'>,
): Counts => {
  const on = (bodyPart: BodyPart) => (part.bodyParts.includes(bodyPart) ? amount : 0);
  // An explosion near a head takes its bonuses, but is no headshot (ABA-605).
  const isExplosion = built.attack.flags?.includes('isAoE') === true;
  return [
    ['onHeadshot', isExplosion ? 0 : on('head')],
    ['onWeakPointHit', on('weakPoint')],
    ['onCrit', amount * critShare(hit)],
    ['onPlainHit', amount * (1 - critShare(hit)) * noProcShare(hit)],
    ['onStatus', amount * hit.trace.procs.reduce((sum, { count }) => sum + count, 0)],
    ...hit.trace.procs.flatMap(({ status, count }) =>
      statusTriggers(status, library).map((trigger) => [trigger, amount * count] as const),
    ),
  ];
};

/** A melee weapon's hit of an attack that isn't heavy or a slam (Melee Animosity's page). */
const isNormalMelee = ({ built }: PelletHit) =>
  built.combo !== undefined &&
  !isHeavy(built.attack) &&
  built.attack.flags?.includes('slam') !== true;

/** A shot that's a normal melee attack meets `onNormalMeleeHit` once, however many hits it makes. */
const normalMeleeHit = ({ event, hits }: Pick<Happened, 'event' | 'hits'>) =>
  event.kind === 'fire' ? anyOf(hits.filter(isOwn).filter(isNormalMelee), event.weight) : 0;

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
  readonly hits: readonly HitOn[];
  /** How much of a hit a fuse that ran out then is (Blast's). */
  readonly fuses: number;
};

type Reading = {
  readonly library: Pick<Library, 'damageTypes'>;
  readonly roller: Roller;
  /** How much of a kill elsewhere is on a weak point: as much as the shots aim at one. */
  readonly weakPoint: number;
  /** What a kill is besides one: a melee kill (ABA-608), a heavy attack kill (ABA-667). */
  readonly kills: readonly Trigger[];
  /** The build casts a module in place of each reload, which isn't one (Blood Forge's page). */
  readonly castsToReload?: boolean;
};

/** A reload's end, not a cast's (ABA-543), and from empty, as every fight's is (ABA-484). */
const reloadMet = (event: TimelineEvent, { castsToReload }: Reading): Counts => {
  if (event.kind !== 'reloadEnd' || castsToReload === true) return [];
  const { share = 1 } = event;
  return [
    ['onReload', share],
    ['onReloadFromEmpty', share],
  ];
};

const killMet = ({ kind }: TimelineEvent, { roller, weakPoint, kills }: Reading): Counts => {
  if (kind !== 'kill') return [];
  const onWeakPoint = ['onWeakPointKill', roller.count(weakPoint)] as const;
  return [['onKill', 1], onWeakPoint, ...kills.map((trigger) => [trigger, 1] as const)];
};

/**
 * The triggers an event met (BIBLE §13): each hit's headshot, weak point hit, crit and procs, and
 * that it did neither (crits and procs are rolled apart), as likely as each; a normal melee attack
 * that hits; a shot that hits, with a big crit or three pellets in one place; a fuse that runs out; a
 * break of shields, by a hit or a tick; a reload's end but a cast's; a cast; and a kill, as likely on
 * a weak point as aimed, and a melee or a heavy attack one by the attack.
 */
export const metAt = ({ event, before, after, hits, fuses }: Happened, reading: Reading): Met =>
  tally([
    ...hits.filter(isOwn).flatMap((hit) => hitCounts(hit, reading.library)),
    ['onNormalMeleeHit', normalMeleeHit({ event, hits })],
    ...shotHits({ event, hits }),
    ['onHitTogether', fuses],
    ...shotCounts(event, hits),
    ...electrifiedHits({ event, before, hits }, reading.library),
    ['onShieldBreak', shieldsBroken(before, after, event.at)],
    ...reloadMet(event, reading),
    ...(event.kind === 'cast' ? [['onAbilityCast', 1] as const] : []),
    ...killMet(event, reading),
  ]);
