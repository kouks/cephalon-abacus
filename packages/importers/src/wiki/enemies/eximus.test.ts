import { describe, expect, it } from 'vitest';

import { enemySchema } from '@abacus/data/schema/enemy';

import { eximusOf } from './eximus';

const healthOf = (health: number, eximusHealth: number) => {
  const base = enemySchema.parse({
    ...{ id: 'somebody', name: 'Somebody', source: 'https://wiki.warframe.com/w/Eximus' },
    ...{ gameVersion: '45.0.5.1', faction: 'fornax-drowners', scalingProfile: 'unaffiliated' },
    ...{ baseLevel: 1, baseHealth: health, baseShield: 0, baseArmor: 50, baseOverguard: 0 },
    bodyParts: [{ id: 'body', multiplier: 1 }],
  });
  return eximusOf({ Stats: { EximusHealth: eximusHealth } }, base)?.['baseHealth'];
};

describe('the health an Eximus grows from (ABA-647)', () => {
  it.each([
    ['the unit’s own, as most entries give', [100, 100, 100]],
    ['another, where the entry gives one', [225, 275, 275]],
    ['the unit’s own, where the Codex’s has a tenth more (Drowner Clotholyst)', [375, 412, 375]],
    [
      'the unit’s own, where the Codex’s has a quarter of 900 more (Sump Fusilier)',
      [100, 250, 100],
    ],
    ['the unit’s own, where the wiki doesn’t know it (Drowner Vomvalyst)', [300, -1, 300]],
  ] as const)('is %s', (_, [health, eximusHealth, expected]) => {
    expect(healthOf(health, eximusHealth)).toBe(expected);
  });
});
