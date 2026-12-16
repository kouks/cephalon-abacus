import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { LayersLeft } from './applyHit';
import { applyHit } from './applyHit';
import type { Defence } from './defence';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { dealt, hit, LAYER_RULES, WEAK_POINT } from '@/testing/hit';

const defenceWith = (left: Partial<LayersLeft>): Defence => ({
  layer: 'health',
  armor: 0,
  rules: LAYER_RULES,
  left: { overguard: 0, shield: 0, health: 1000, ...left },
});

/** The white hit of an attack that never crits. */
const whiteOf = (damage: object, left: Partial<LayersLeft>, rest: object = {}) =>
  dealt({ attack: { damage, critChance: 0 }, defence: defenceWith(left), ...rest })[0];

const rounded = (tier: ReturnType<typeof whiteOf>) =>
  tier?.dealt.map(({ layer, shown, applied }) => [layer, shown, Number(applied.toFixed(6))]);

describe('one hit on the layers in order', () => {
  it('meets each layer as that layer takes it: Toxin passes shields', () => {
    const white = whiteOf({ impact: 50, toxin: 50 }, { shield: 1000 });
    expect(rounded(white)).toEqual([
      ['shield', 50, 50],
      ['health', 50, 50],
    ]);
    expect(white?.left).toEqual({ overguard: 0, shield: 950, health: 950 });
  });

  it('lets 5% of the rest past shields on the body, and all of it on a weak point', () => {
    const left = { shield: 50 };
    expect(rounded(whiteOf({ impact: 100 }, left))).toEqual([
      ['shield', 97, 50],
      ['health', 3, 2.5],
    ]);
    const weakPoint = dealt(
      { attack: { damage: { impact: 100 }, critChance: 0 }, defence: defenceWith(left) },
      WEAK_POINT,
    )[0];
    expect(rounded(weakPoint)).toEqual([
      ['shield', 50, 50],
      ['health', 50, 50],
    ]);
  });

  it('has a row for each crit tier', () => {
    const tiers = dealt({ attack: { critChance: 1.5 }, defence: defenceWith({}) });
    expect(tiers.map(({ tier, chance }) => [tier, chance])).toEqual([
      [1, 0.5],
      [2, 0.5],
    ]);
  });

  it('shows one number for a hit that breaks Overguard (T-44)', () => {
    expect(rounded(whiteOf({ void: 100 }, { overguard: 100, shield: 1000 }))).toEqual([
      ['overguard', 133, 100],
      ['shield', undefined, 33.333333],
    ]);
  });

  describe('a shield a hit breaks on a weak point, over armor (T-47)', () => {
    const armored = (assumptions: object) =>
      dealt(
        {
          attack: { damage: { impact: 100 }, critChance: 0 },
          defence: { ...defenceWith({ shield: 50 }), armor: 300 },
          assumptions,
        },
        WEAK_POINT,
      )[0];

    it('shows what it had left, by default', () => {
      expect(rounded(armored({}))).toEqual([
        ['shield', 50, 50],
        ['health', 35, 35],
      ]);
    });

    it('shows the hit less the number on health, without breakShownInOwnTerms', () => {
      expect(rounded(armored({ breakShownInOwnTerms: false }))?.[0]).toEqual(['shield', 65, 50]);
    });
  });
});

describe('resolving only the layers a hit meets (ABA-498)', () => {
  const setup = { attack: { damage: { impact: 60, toxin: 40, void: 20 }, critChance: 0.5 } };
  const cases: readonly (readonly [string, Partial<LayersLeft>, boolean])[] = [
    ['health alone', {}, false],
    ['shields', { shield: 50 }, false],
    ['Overguard', { overguard: 50 }, false],
    ['Overguard and shields', { overguard: 30, shield: 40 }, false],
    ["the gate's window, its shields gone", {}, true],
  ];

  it.each(cases)('deals what resolving every layer in full does: %s', (_name, left, gated) => {
    const defence = { ...defenceWith(left), gated };
    const tiersOn = (layer: Layer) =>
      hit({ ...setup, defence: { ...defence, layer, gated: false } }).tiers;
    const [overguard, shield, health] = [
      tiersOn('overguard'),
      tiersOn('shield'),
      tiersOn('health'),
    ];
    const perType = (tiers: typeof health, index: number) => must(tiers[index], 'a tier').perType;
    const options = {
      isWeakPoint: false,
      isShownInOwnTerms: DEFAULT_ASSUMPTIONS.breakShownInOwnTerms,
      isGated: gated,
    };
    const every = health.map(({ tier, chance }, index) => ({
      tier,
      chance,
      ...applyHit(
        defence.left,
        {
          overguard: perType(overguard, index),
          shield: perType(shield, index),
          health: perType(health, index),
        },
        options,
      ),
    }));
    expect(every).toHaveLength(2);
    expect(dealt({ ...setup, defence })).toEqual(every);
  });
});
