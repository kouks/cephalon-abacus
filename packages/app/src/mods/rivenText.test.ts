import { describe, expect, it } from 'vitest';

import { rivenStatsIn } from './rivenText';

/** What Tesseract read off T-90's Felarx riven, misreadings and all. */
const FELARX = `FELARX CRITATIS
18
+136.7% Multishot
+276% Weak Point Damage
+110.1% Toxin
-88.7% Critlcal Chance
MR 12 · Rerolls 3`;

describe('rivenStatsIn (ABA-110)', () => {
  it('reads each stat line to its stat and value, a letter misread or not, the spliced trait last', () => {
    const { stats, count, unread } = rivenStatsIn(FELARX);
    expect(stats).toEqual([
      { stat: 'multishot', value: 1.367 },
      { stat: 'toxin', value: 1.101 },
      { stat: 'critChance', value: -0.887 },
      {},
      { stat: 'weakPointDamage', value: 2.76 },
    ]);
    expect([count, unread]).toEqual([4, []]);
  });

  it('reads a faction multiplier, an amount, a label that wraps, and the spliced trait last', () => {
    const { stats } = rivenStatsIn(
      'x1.46 Damage to Grineer\n+60.4% Viral\n−2.7m Range\n+90% Critical Chance (x2 for\nHeavy Attacks)',
    );
    expect(stats).toEqual([
      { stat: 'grineer', value: 1.46 },
      { stat: 'range', value: -2.7 },
      { stat: 'critChanceHeavy', value: 0.9 },
      {},
      { stat: 'viral', value: 0.604 },
    ]);
  });

  it('says which lines with a number name no stat', () => {
    expect(rivenStatsIn('+50% Banana Peel\n+12,5% Status Chance').unread).toEqual([
      '+50% Banana Peel',
    ]);
    expect(rivenStatsIn('+12,5% Status Chance').stats[0]).toEqual({
      stat: 'statusChance',
      value: 0.125,
    });
  });
});
