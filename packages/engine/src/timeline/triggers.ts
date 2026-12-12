import type { Library } from '@abacus/data/load/library';
import type { Trigger } from '@abacus/data/schema/condition';
import type { BodyPart } from '@abacus/data/schema/effect';

import { isHeavy } from '@/build/combo';

import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { HitResult } from '@/resolve/resolveHit';
import type { Roller } from '@/resolve/roller';

import type { EnemyState } from './enemyState';
import type { TimelineEvent } from './events';
import { gateShare } from './gate';
import type { PelletHit } from './pellet';
import type { Met } from './switches';

type Counts = readonly (readonly [Trigger, number])[];

/** How likely a hit is to crit: its tiers past white. */
const critShare = ({ tiers }: HitResult) =>
  tiers.reduce((sum, { tier, chance }) => (tier > 0 ? sum + chance : sum), 0);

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
    ...hit.trace.procs.flatMap(({ status, count }) =>
      statusTriggers(status, library).map((trigger) => [trigger, amount * count] as const),
    ),
  ];
};

/** A hit of the weapon's own that gets to the enemy: the extra hits a module makes meet none. */
export const isOwn = ({ hit }: PelletHit) =>
  hit.trace.extraOf === undefined && reachesTarget(hit.trace.factors);

/**
 * A melee weapon's hit of an attack that isn't heavy (Melee Animosity's page).
 * shortcut: a slam counts too, as only its id tells it from a swing; matters only to a slam rotation.
 */
const isNormalMelee = ({ built }: PelletHit) => built.combo !== undefined && !isHeavy(built.attack);

/** A shot that's a normal melee attack meets `onNormalMeleeHit` once, however many hits it makes. */
const normalMeleeHit = ({ event, hits }: Pick<Happened, 'event' | 'hits'>) =>
  event.kind === 'fire' && hits.filter(isOwn).some(isNormalMelee) ? event.weight : 0;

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
};

/**
 * The triggers an event met (BIBLE §13): each hit's headshot, weak point hit, crit and procs, and
 * that it did neither (crits and procs are rolled apart), as likely as each; a normal melee attack
 * that hits; a break of the enemy's shields, by a hit or a tick; the end of a reload; and a
 * kill elsewhere, on a weak point as often as the shots aim at one.
 */
export const metAt = ({ event, before, after, hits }: Happened, reading: Reading): Met =>
  tally([
    ...hits.filter(isOwn).flatMap((hit) => hitCounts(hit, reading.library)),
    ['onNormalMeleeHit', normalMeleeHit({ event, hits })],
    ['onShieldBreak', shieldsBroken(before, after, event.at)],
    ...(event.kind === 'reloadEnd' ? [['onReload', 1] as const] : []),
    ...(event.kind === 'kill'
      ? [
          ['onKill', 1] as const,
          ['onWeakPointKill', reading.roller.count(reading.weakPoint)] as const,
        ]
      : []),
  ]);
