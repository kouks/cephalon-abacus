import type { Trigger } from '@abacus/data/schema/condition';

import type { TimelineEvent } from './events';
import { isShot } from './events';
import { amountOf, anyOf, isOwn, tierShare } from './ownHits';
import type { PelletHit } from './pellet';

/** A hit, and the enemy it landed on, by its place among the fight's. */
export type HitOn = PelletHit & { readonly enemy: number };

type Shot = { readonly event: TimelineEvent; readonly hits: readonly HitOn[] };

const isProjectile = ({ built }: PelletHit) => built.attack.shotType === 'projectile';

const groupsOf = (hits: readonly HitOn[], by: (hit: HitOn) => number) => [
  ...Map.groupBy(hits, by).values(),
];

const sumOf = (groups: readonly (readonly HitOn[])[], count: (hits: readonly HitOn[]) => number) =>
  groups.reduce((sum, hits) => sum + count(hits), 0);

/**
 * How many hits those of one moment count as: one, but for a projectile's on several enemies, one on
 * each (Secondary Enervate's page), however many pellets land and whatever explodes (Pavel, ABA-609).
 */
const togetherOf = (hits: readonly HitOn[], weight: number) =>
  Math.max(
    anyOf(hits, weight),
    sumOf(
      groupsOf(hits.filter(isProjectile), ({ enemy }) => enemy),
      (on) => anyOf(on, weight),
    ),
  );

/**
 * A shot meets `onHit` once, a projectile's pellets once each (Split Flights' page), and
 * `onHitTogether` and `onBigCrit` once a moment: the latter as likely as one of its hits is an orange
 * crit or more. A delayed explosion is a shot of its own (ABA-412), and each of its pellets a moment,
 * as a Kompressa's bubbles don't land together (ABA-609).
 * shortcut: a moment's big crits count as many as they are expected, up to one; exact with one pellet.
 */
export const shotHits = ({ event, hits }: Shot): readonly (readonly [Trigger, number])[] => {
  const own = hits.filter(isOwn);
  if (!isShot(event) || own.length === 0) return [];
  const { weight } = event;
  const others = own.filter((hit) => !isProjectile(hit));
  const moments = event.kind === 'explosion' ? groupsOf(own, ({ pellet }) => pellet) : [own];
  const bigOf = (moment: readonly HitOn[]) =>
    moment.reduce((sum, { hit, amount }) => sum + amount * tierShare(hit, 2), 0);
  return [
    ['onHit', amountOf(own.filter(isProjectile)) + anyOf(others, weight)],
    ['onHitTogether', sumOf(moments, (moment) => togetherOf(moment, weight))],
    ['onBigCrit', sumOf(moments, (moment) => Math.min(bigOf(moment), weight))],
  ];
};
