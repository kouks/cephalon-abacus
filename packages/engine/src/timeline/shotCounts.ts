import type { Trigger } from '@abacus/data/schema/condition';
import type { Attack } from '@abacus/data/schema/attack';

import { mergesMultishot } from '@/resolve/merged';

import type { TimelineEvent } from './events';
import { amountOf, isOwn } from './ownHits';
import type { PelletHit } from './pellet';

/** How likely three or more of some things happen, each as likely as its chance, apart from the rest. */
const threeOf = (chances: readonly number[]): number => {
  const fewer = chances.reduce<readonly number[]>(
    (ways, chance) =>
      ways.map((way, count) => way * (1 - chance) + (ways[count - 1] ?? 0) * chance),
    [1, 0, 0],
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
  return weight * threeOf(chances);
};

/**
 * A shot with three or more pellets on weak points, and one with as many elsewhere, each once a shot,
 * which can be both (Shotgun Chipflip's page): of the attack fired, whose direct hits start it.
 * shortcut: a delayed explosion's hits count for none, as they are a shot of their own (ABA-412).
 */
export const shotCounts = (
  event: TimelineEvent,
  hits: readonly PelletHit[],
): readonly (readonly [Trigger, number])[] => {
  const own = hits.filter(isOwn);
  const [first] = own;
  if (event.kind !== 'fire' || first === undefined) return [];
  const shot = own.filter(isOf(first.built.attack));
  const elsewhere = shot.filter((hit) => !onWeakPoint(hit));
  return [
    ['onThreeWeakPointHits', shareOf(shot.filter(onWeakPoint), event.weight)],
    ['onThreeOtherHits', shareOf(elsewhere, event.weight)],
  ];
};
