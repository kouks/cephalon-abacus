import { comparedColumn, comparedFight, SIX_PICKS } from './comparison';
import { groupFight } from './groupFight';

/** A build that clears the battle group in its 15 s, and one that doesn't (ABA-577). */
const PICKS = [0, 4].flatMap((at) => SIX_PICKS[at] ?? []);

export const groupColumns = PICKS.map((pick, index) => comparedColumn(pick, index, groupFight));

export const groupFights = PICKS.map((pick, index) => comparedFight(pick, index, groupFight));
