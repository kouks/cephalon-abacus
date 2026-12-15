import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { slugOf } from '../read';
import type { EvolutionPage } from './evolutions';
import { effectsOf, evolutionPagesIn, withListedEvolutions } from './evolutions';
import { linesFor } from './table';

const root = path.resolve(import.meta.dirname, '../../../../..');
const pages = evolutionPagesIn((file) => readFileSync(path.join(root, file), 'utf8'));

describe('an evolution’s effects (ABA-260)', () => {
  it('maps each line a bucket says exactly', () => {
    expect(
      effectsOf([
        '+20% Reload Speed',
        '+8% Direct Damage per Status Type affecting the target',
        'Wall Latch: +50% Damage.',
      ]),
    ).toEqual([
      { bucket: 'reload', op: 'STACKING_MULTIPLY', value: 0.2 },
      {
        bucket: 'damage.conditionOverload',
        op: 'STACKING_MULTIPLY',
        value: { value: 0.08, times: ['statusType'] },
      },
    ]);
  });

  it.each([
    ['Increase Base Damage by +24.', 'base.damage', 24],
    ['Increase Base Critical Chance by +12%.', 'base.critChance', 0.12],
    ['Increase Base Critical Damage Multiplier by +0.4x.', 'base.critMultiplier', 0.4],
    ['Increase Base Status by +6% per projectile.', undefined, 0],
    ['Increase Base Status Chance by +10%', 'base.statusChance', 0.1],
    ['Increase Base Magazine Capacity by +12.', 'base.magazine', 12],
    ['+1 Base Multishot.', 'base.multishot', 1],
    ['Increase Base Ammo Capacity to 200.', undefined, 0],
    ['Increase Base Critical Chance by 10% of current Status Chance, up to 40%.', undefined, 0],
  ])('adds "%s" to the base: %s (ABA-277)', (text, bucket, value) => {
    const want = bucket === undefined ? [] : [{ bucket, op: 'ADD', value }];
    expect(effectsOf([text])).toEqual(want);
  });

  it.each([
    ['-10% Critical Chance', 'crit.chanceFlat', -0.1],
    ['+20% Status Chance', 'status.chanceFlat', 0.2],
  ])('adds "%s" after mods, flat: %s (ABA-421)', (text, bucket, value) => {
    expect(effectsOf([text])).toEqual([{ bucket, op: 'ADD', value }]);
  });

  it.each([
    ['+50% Magazine Reloaded/s when Holstered', 0.5],
    ['+20% Magazine Reloaded per second when Holstered.', 0.2],
  ])('reloads "%s" of the magazine a second while holstered', (text, value) => {
    expect(effectsOf([text])).toEqual([{ bucket: 'holsterReload', op: 'ADD', value }]);
  });

  it('gives a form its own: Sybaris’s status doubles in it', () => {
    const form = { attackTags: ['incarnon'] };
    const add = { bucket: 'base.statusChance', op: 'ADD', value: 0.15 };
    expect(effectsOf(['Increase Base Status Chance by +15% for Incarnon Form.'])).toEqual([
      { ...add, filter: form },
    ]);
    expect(
      effectsOf(['Increase Base Status Chance by +15% Effect doubles in Incarnon Form.']),
    ).toEqual([add, { ...add, filter: form }]);
  });

  it('stops at a line that sets a condition', () => {
    expect(effectsOf(['+25% Fire Rate', 'On Reload:', '+30% Multishot'])).toEqual([
      { bucket: 'fireRate', op: 'STACKING_MULTIPLY', value: 0.25 },
    ]);
  });
});

const PAGE: EvolutionPage = {
  key: 'braton',
  page: 'Braton_Incarnon_Genesis',
  table: {
    variants: ['Braton', 'Braton Prime'],
    choices: [
      {
        tier: 2,
        name: 'Rapid Wrath',
        lines: ['+X% Fire Rate'],
        values: [{ X: '20' }, { X: '30' }],
      },
    ],
  },
};

describe('a gun’s listed evolutions', () => {
  const gun = { name: 'Braton Prime', slot: 'primary', attacks: [], incarnon: { charges: 20 } };

  it('are its variant’s, each its page’s module', () => {
    expect(withListedEvolutions(gun, [PAGE], '44.1')['incarnon']).toEqual({
      charges: 20,
      evolutions: [
        {
          tier: 2,
          choices: [
            {
              id: 'braton-rapid-wrath',
              name: 'Rapid Wrath',
              source: 'https://wiki.warframe.com/w/Braton_Incarnon_Genesis',
              gameVersion: '44.1',
              kind: 'evolution',
              description: ['+30% Fire Rate'],
              compat: { slots: ['primary'] },
              effects: [{ bucket: 'fireRate', op: 'STACKING_MULTIPLY', value: 0.3 }],
            },
          ],
        },
      ],
    });
  });

  it.each([
    ['takes no form', { ...gun, incarnon: undefined }],
    ['no page lists', { ...gun, name: 'Braton Vandal' }],
  ])('are none on a gun that %s', (_, weapon) => {
    expect(withListedEvolutions(weapon, [PAGE], '44.1')).toBe(weapon);
  });
});

const linesOf = (page: EvolutionPage) =>
  page.table.variants.flatMap((_, variant) =>
    page.table.choices.flatMap((choice) => linesFor(choice, variant)),
  );

describe('the saved pages', () => {
  it.each(pages.map((page) => [page.key, page] as const))(
    '%s fills every placeholder',
    (_, page) => {
      expect(linesOf(page).filter((line) => /\b[XYZ](?=x?\b)|\d(%%|xx)/.test(line))).toEqual([]);
    },
  );

  it.each(pages.map((page) => [page.key, page] as const))(
    '%s names each choice once',
    (_, page) => {
      const ids = page.table.choices.map(({ name }) => slugOf(name));
      expect(ids).toEqual([...new Set(ids)]);
      expect(new Set(page.table.choices.map(({ tier }) => tier)).size).toBeGreaterThanOrEqual(3);
    },
  );
});
