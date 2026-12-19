import type { GroupTimeline } from '@abacus/engine';

/** How many of a group's enemies died in the fight shown. */
export const deathsIn = ({ enemies }: Pick<GroupTimeline, 'enemies'>) =>
  enemies.filter(({ diedAt }) => diedAt !== undefined).length;
