import type { Enemy, Role } from '@abacus/data/schema/enemy';
import type { Library } from '@abacus/data/load/library';
import type { GroupEnemy, GroupTimeline } from '@abacus/engine';

import type { Range } from '@/graphs/time';

/** One enemy of a battle group as the run's views name and mark it (ABA-599). */
export type Foe = {
  /** Its place among the enemies, as the fight's events name it. */
  readonly index: number;
  /** Its kind and a number, the nearest first: "Kuva Lancer 3". */
  readonly name: string;
  /** The same where room is short, without its faction's word: "Lancer 3". */
  readonly short: string;
  readonly role: Role;
  /** Whether it was never the target: its mark is hollow. */
  readonly isHollow: boolean;
  /** How far from the player it stood, in metres. */
  readonly distance: number;
};

const distanceOf = ({ place }: GroupEnemy) => Math.hypot(place.x, place.y);

/** A kind's name without the word its faction's has too: "Kuva Lancer" of the Kuva Grineer. */
const shortOf = ({ name, faction }: Enemy, library: Library) => {
  const [first = '', ...rest] = name.split(' ');
  const words = library.factions.get(faction)?.name.split(' ') ?? [];
  return rest.length > 0 && words.includes(first) ? rest.join(' ') : name;
};

const EPSILON = 1e-9;

/** A stretch an enemy was the target for. */
export type Stretch = { readonly enemy: number; readonly range: Range };

/**
 * Each target's stretch: until it died or another was the target, or the run ended. One that dies of
 * the shot that killed the target before it was never fired at, so it isn't one.
 */
export const stretchesOf = (
  { target, enemies }: Pick<GroupTimeline, 'target' | 'enemies'>,
  lasted: number,
): readonly Stretch[] =>
  target.flatMap(({ t, value }, index) => {
    const until = Math.min(enemies[value]?.diedAt ?? lasted, target[index + 1]?.t ?? lasted);
    const isFiredAt = index === 0 || until > t + EPSILON;
    return isFiredAt ? [{ enemy: value, range: { from: t, until } }] : [];
  });

/** Every enemy of the group, in the order the fight has them. */
export const foesOf = (group: GroupTimeline, library: Library): readonly Foe[] => {
  const { enemies } = group;
  const targeted = new Set(stretchesOf(group, Infinity).map(({ enemy }) => enemy));
  return enemies.map((enemy, index) => {
    const { id, role } = enemy;
    const kind = library.enemies.get(id);
    const distance = distanceOf(enemy);
    // Two as far are numbered in the fight's order.
    const nearer = enemies.filter((other, at) => {
      const apart = distanceOf(other) - distance;
      return other.id === id && (apart < 0 || (apart === 0 && at < index));
    });
    const number = String(nearer.length + 1);
    return {
      ...{ index, role, distance },
      name: `${kind?.name ?? id} ${number}`,
      short: `${kind === undefined ? id : shortOf(kind, library)} ${number}`,
      isHollow: !targeted.has(index),
    };
  });
};

/** Which enemy a shot at a moment was fired at: one that kills it makes another the target at once. */
export const firedAt = ({ target }: GroupTimeline, t: number) =>
  (target.findLast((step) => step.t < t - EPSILON) ?? target[0])?.value;
