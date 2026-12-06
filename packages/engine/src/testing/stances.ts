import { item } from '@abacus/data/testing/item';

/**
 * A heavy blade's stance for tests (BIBLE §12). Its neutral combo takes 2 s at attack speed 1: a
 * 300% swing, then one that lands 200% twice with a forced Bleed each time and 100% with Slash ×
 * 1.25. Its block combo has no time, and its forward combo has the wiki's StatusMultiplier.
 */
export const TEST_STANCE = {
  ...item('test-stance'),
  class: 'heavy-blade',
  combos: [
    {
      input: 'neutral',
      duration: 2,
      swings: [
        { hits: [{ multiplier: 3, count: 1 }] },
        {
          hits: [
            { multiplier: 2, count: 2, forcedProcs: [{ status: 'bleed', count: 1 }] },
            { multiplier: 1, count: 1, physical: { slash: 1.25 } },
          ],
        },
      ],
    },
    { input: 'block', swings: [{ hits: [{ multiplier: 1, count: 1 }] }] },
    {
      input: 'forward',
      duration: 1,
      swings: [{ hits: [{ multiplier: 1, count: 1, statusMultiplier: 2 }] }],
    },
  ],
};

/** A nikana's, for a stance of another class. */
export const STANCE_ITEMS = [TEST_STANCE, { ...TEST_STANCE, id: 'nikana-stance', class: 'nikana' }];
