import { describe, expect, it } from 'vitest';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';

import { library, weaponOf } from '@/testing/library';

import { draftOfRead, rivenStatsIn } from './rivenText';

/** What Tesseract read off T-90's Felarx riven, misreadings and all. */
const FELARX = `FELARX CRITATIS
18
+136.7% Multishot
+276% Weak Point Damage
+110.1% Toxin
-88.7% Critlcal Chance
MR 12 · Rerolls 3`;

describe('rivenStatsIn (ABA-110)', () => {
  it('reads each stat line to its stat and value, a letter misread or not, in the card’s order', () => {
    expect(rivenStatsIn(FELARX)).toEqual([
      { stat: 'multishot', value: 1.367 },
      { stat: 'weakPointDamage', value: 2.76 },
      { stat: 'toxin', value: 1.101 },
      { stat: 'critChance', value: -0.887 },
    ]);
  });

  it('reads a faction multiplier, an amount and a label that wraps', () => {
    const stats = rivenStatsIn(
      'x1.46 Damage to Grineer\n+60.4% Viral\n−2.7m Range\n+90% Critical Chance (x2 for\nHeavy Attacks)',
    );
    expect(stats).toEqual([
      { stat: 'grineer', value: 1.46 },
      { stat: 'viral', value: 0.604 },
      { stat: 'range', value: -2.7 },
      { stat: 'critChanceHeavy', value: 0.9 },
    ]);
  });

  it('reads a label that wraps past the art’s marks between its lines (ABA-354)', () => {
    expect(rivenStatsIn('+277.9% Weak Point\n#\n! |\nDamage\n+129% Multishot')).toEqual([
      { stat: 'weakPointDamage', value: 2.779 },
      { stat: 'multishot', value: 1.29 },
    ]);
  });

  it('takes no bare number for a stat’s, nor a stat’s line for a label’s end (ABA-354)', () => {
    const noise =
      '6 Yas\n15 xa\n~ Ti\n+91.4% Fire Rate\n-3% e\n+129% Multishot\n0.57 Damage to Infested';
    expect(rivenStatsIn(noise)).toEqual([
      { stat: 'fireRate', value: 0.914 },
      { stat: 'multishot', value: 1.29 },
      { stat: 'infested', value: 0.57 },
    ]);
  });

  it('drops what OCR found either side of a stat: the card’s art, the rest of the screen', () => {
    expect(rivenStatsIn('=| +111.3% Toxin eo\nEquip +87.2% Critical Chance')).toEqual([
      { stat: 'toxin', value: 1.113 },
      { stat: 'critChance', value: 0.872 },
    ]);
  });

  it('reads past an element’s icon, read as a mark or two, to its name (ABA-372)', () => {
    expect(rivenStatsIn('+110.1% 2 Toxin\n+60.4% ®Viral\n+55.7% « Ammo Efficiency')).toEqual([
      { stat: 'toxin', value: 1.101 },
      { stat: 'viral', value: 0.604 },
      { stat: 'ammoEfficiency', value: 0.557 },
    ]);
  });

  it('passes over lines with a number that name no stat', () => {
    expect(rivenStatsIn('+50% Banana Peel\n+12,5% Status Chance')).toEqual([
      { stat: 'statusChance', value: 0.125 },
    ]);
  });
});

describe('draftOfRead', () => {
  const felarx = { kind: rivenKindOf(weaponOf('felarx')), traits: library.rivens };

  it('puts the stats a riven rolls as bonuses in the positives, and the first other the negative', () => {
    expect(draftOfRead(rivenStatsIn(FELARX), felarx)).toEqual({
      positives: [
        { stat: 'multishot', value: 1.367 },
        { stat: 'weakPointDamage', value: 2.76 },
        { stat: 'toxin', value: 1.101 },
      ],
      negative: { stat: 'critChance', value: -0.887 },
    });
  });

  it('takes less recoil as a positive, leaves two places for positives, and adds no negative', () => {
    expect(draftOfRead(rivenStatsIn('-50% Weapon Recoil'), felarx)).toEqual({
      positives: [{ stat: 'recoil', value: -0.5 }, {}],
    });
  });
});
