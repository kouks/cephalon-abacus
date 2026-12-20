import type { Library } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { Trigger } from '@abacus/data/schema/condition';

import { mergesMultishot } from '@/resolve/merged';

import type { EnemyState } from './enemyState';
import type { TimelineEvent } from './events';
import { amountOf, anyOf, isOwn } from './ownHits';
import type { PelletHit } from './pellet';
import type { HitOn } from './shotHits';
import { stacksAt } from './statuses';

type Counts = readonly (readonly [Trigger, number])[];

/** How likely `least` or more of some things happen, each as likely as its chance, apart from the rest. */
const manyOf = (least: number, chances: readonly number[]): number => {
  const fewer = chances.reduce<readonly number[]>(
    (ways, chance) =>
      ways.map((way, count) => way * (1 - chance) + (ways[count - 1] ?? 0) * chance),
    Array.from({ length: least }, (_, count) => (count === 0 ? 1 : 0)),
  );
  return Math.max(1 - fewer.reduce((sum, way) => sum + way, 0), 0);
};

const onWeakPoint = ({ part }: PelletHit) => part.bodyParts.includes('weakPoint');

const isOf =
  (fired: Attack) =>
  ({ built: { attack } }: PelletHit) =>
    attack.id === fired.id ||
    (attack.shotType === 'aoe' && (fired.linkedAttacks ?? []).includes(attack.id));

/**
 * How much of a shot has three or more of its pellets among these hits. A pellet counts once however
 * many enemies it goes through, and once more for the explosion it sets off as it lands (Astilla's).
 * A beam's merged pellets count as enough: every beam shotgun does it, two beams included.
 */
const shareOf = (hits: readonly PelletHit[], weight: number) => {
  const [first] = hits;
  if (first === undefined) return 0;
  if (mergesMultishot(first.built.attack)) return Math.min(amountOf(hits), weight);
  const pellets = Map.groupBy(hits, ({ pellet, built }) => `${String(pellet)} ${built.attack.id}`);
  const chances = [...pellets.values()].map((each) => Math.min(amountOf(each) / weight, 1));
  return weight * manyOf(3, chances);
};

/** Three or more of its pellets on weak points, and as many elsewhere (Shotgun Chipflip's page). */
const pelletCounts = (hits: readonly HitOn[], fired: Attack, weight: number): Counts => {
  const shot = hits.filter(isOf(fired));
  const elsewhere = shot.filter((hit) => !onWeakPoint(hit));
  return [
    ['onThreeWeakPointHits', shareOf(shot.filter(onWeakPoint), weight)],
    ['onThreeOtherHits', shareOf(elsewhere, weight)],
  ];
};

/** A second and a third enemy its pellets hit themselves (Sentient Barrage's charges). */
const enemyCounts = (hits: readonly HitOn[], { id }: Attack, weight: number): Counts => {
  const direct = hits.filter(({ built }) => built.attack.id === id);
  const enemies = [...Map.groupBy(direct, ({ enemy }) => enemy).values()];
  const chances = enemies.map((on) => anyOf(on, weight) / weight);
  return [
    ['onSecondEnemyHit', weight * manyOf(2, chances)],
    ['onThirdEnemyHit', weight * manyOf(3, chances)],
  ];
};

/**
 * What a shot meets by where its hits land: each on Overguard (Primary Darkshot), and, once a shot,
 * by how many of its pellets land in one place, or enemies it hits: of the attack fired, whose direct
 * hits start it.
 * shortcut: a delayed explosion's pellets aren't counted, as they are a shot of their own (ABA-412).
 */
export const shotCounts = (event: TimelineEvent, hits: readonly HitOn[]): Counts => {
  const own = hits.filter(isOwn);
  const onOverguard = own.filter(({ hit }) => hit.trace.layer === 'overguard');
  const overguard = ['onOverguardHit', amountOf(onOverguard)] as const;
  const [first] = own;
  if (event.kind !== 'fire' || first === undefined) return [overguard];
  const { attack } = first.built;
  const { weight } = event;
  return [overguard, ...pelletCounts(own, attack, weight), ...enemyCounts(own, attack, weight)];
};

type Electrified = {
  readonly event: TimelineEvent;
  readonly before: EnemyState;
  readonly hits: readonly HitOn[];
};

/**
 * A shot that hits an enemy with Electricity on it already, once a shot (Galvanic Reload's page), as
 * likely as a stack is on it.
 * shortcut: it reads the enemy fired at alone, not those its pellets reach past it.
 */
export const electrifiedHits = (
  { event, before, hits }: Electrified,
  { damageTypes }: Pick<Library, 'damageTypes'>,
): Counts => {
  const status = damageTypes.get('electricity')?.proc;
  if (event.kind !== 'fire' || status === undefined) return [];
  const stacks = Math.min(stacksAt(before.statuses, status, event.at), 1);
  return [['onElectrifiedHit', stacks * anyOf(hits.filter(isOwn), event.weight)]];
};
