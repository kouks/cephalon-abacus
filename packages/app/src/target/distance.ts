import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

/** Metres to the target, until the player sets it. */
export const DISTANCE = 10;
/** To a battle group with a melee weapon: from 10 m a swing reaches few of them (ABA-635). */
const GROUP_MELEE_DISTANCE = 2;

/** What is fought, how far off, and the weapon it is fought with. */
type Fight = readonly [Pick<Scenario, 'distance' | 'group'>, Pick<Weapon, 'melee'> | undefined];

const startingAt = ([{ group }, weapon]: Fight) =>
  group !== undefined && weapon?.melee !== undefined ? GROUP_MELEE_DISTANCE : DISTANCE;

/** The distance as the target or the weapon changes: the new one's, unless the player set another. */
export const distanceAfter = (before: Fight, after: Fight) =>
  before[0].distance === startingAt(before) ? startingAt(after) : before[0].distance;
