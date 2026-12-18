import type { Assumption } from './assumption';

/** The rules of a fight against a group the wiki doesn't settle: what reaches the other enemies. */
export const ON_GROUPS = {
  /** If not: only its hit on the target meets them; its hits on the others meet none. */
  explosionHitsEach: {
    words:
      'An explosion’s hit on each enemy it reaches meets the triggers of a hit: its crits and procs.',
    default: true,
    settled: false,
    test: 'T-135',
    bible: '§18',
  },
  /** If not: 0.6 m, the most the wiki's Butcher example allows (three torsos over 1.2 m). */
  bodyThickness: {
    words: 'An enemy’s body takes 0.5 m of a shot’s punch-through.',
    default: true,
    settled: false,
    test: 'T-136',
    bible: '§18',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
