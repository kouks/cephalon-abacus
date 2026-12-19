import { killLabel } from '@/results/killTime';

const ENEMY = {
  health: 'Enemy health',
  theHealth: 'The enemy’s health',
  time: killLabel(false),
  kills: 'kills',
  none: 'none killed',
};

const GROUP: typeof ENEMY = {
  health: 'Group health',
  theHealth: 'The group’s health',
  time: killLabel(true),
  kills: 'clears',
  none: 'none cleared',
};

/** What Compare's fight calls the health and the kill: one enemy's, or a battle group's (ABA-577). */
export const fightWordsOf = (isGroup = false) => (isGroup ? GROUP : ENEMY);
