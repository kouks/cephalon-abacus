import type { Assumption } from './assumption';

/**
 * The rules of a fight against a group the wiki doesn't settle: what reaches the other enemies. The
 * group model is an approximation, so each is one rule for every enemy and weapon (BIBLE §18).
 */
export const ON_GROUPS = {
  /**
   * Pavel's word: the radial attack's hit on each enemy meets the triggers of a hit, where a weapon
   * has an initial hit and a radial attack, the initial hit on the target alone. If not: only its
   * hit on the target meets them; its hits on the others meet none.
   */
  explosionHitsEach: {
    words:
      'An explosion’s hit on each enemy it reaches meets the triggers of a hit: its crits and procs.',
    default: true,
    settled: true,
    test: 'T-135',
    bible: '§18',
  },
  /**
   * Pavel's word: it varies from enemy to enemy, and 0.5 m for every body is the trade-off. If not:
   * 0.6 m, the most the wiki's Butcher example allows (three torsos over 1.2 m).
   */
  bodyThickness: {
    words: 'An enemy’s body takes 0.5 m of a shot’s punch-through.',
    default: true,
    settled: true,
    test: 'T-136',
    bible: '§18',
  },
  /**
   * Pavel's word: it varies from weapon to weapon, and 180° is the estimate for all. If not: all
   * around the player, a whole circle.
   */
  swingArc: {
    words: 'A melee swing reaches the enemies in its range in front of the player, a half circle.',
    default: true,
    settled: true,
    test: 'T-137',
    bible: '§18',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
