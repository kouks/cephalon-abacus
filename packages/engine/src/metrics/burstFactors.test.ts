import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { add, mod, SERRATION, SPLIT_CHAMBER } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';
import type { FactorName } from '@/trace/hitTrace';

import type { BuildMetrics } from './buildMetrics';

const factorOf = ({ burstFactors }: BuildMetrics, name: FactorName) =>
  must(
    burstFactors.find((each) => each.name === name),
    `A ${name} factor`,
  );

const productOf = ({ burstFactors }: BuildMetrics) =>
  burstFactors.reduce((product, { value }) => product * value, 1);

const sourcesOf = (metrics: BuildMetrics, name: FactorName) =>
  factorOf(metrics, name).effects.map(({ source }) => source.id);

const ON_HEAD_AND_BODY = { aim: { head: 0.5, body: 0.5 } };

/** At level 100 the test enemy is Grineer, which takes 1.5x Impact, with no armor. */
const ON_GRINEER = { enemy: { id: 'test-enemy', level: 100, steelPath: false, modifiers: [] } };

describe('burst DPS as a chain of factors (ABA-409, BIBLE §15)', () => {
  it('is the base, multishot, the types’ shares and the rest, then fire rate: 265 × 1.9 × 33/32 × 8', () => {
    const metrics = measureBuild({ modules: [SERRATION, SPLIT_CHAMBER] });
    expect(metrics.burstFactors.map(({ name }) => name).slice(0, 3)).toEqual([
      'base',
      'multishot',
      'share',
    ]);
    expect(factorOf(metrics, 'base').value).toBeCloseTo(265, 9);
    expect(factorOf(metrics, 'multishot').value).toBeCloseTo(1.9, 9);
    expect(factorOf(metrics, 'share').value).toBeCloseTo(33 / 32, 9);
    expect(factorOf(metrics, 'fireRate').value).toBe(8);
    expect(metrics.burstFactors.at(-1)?.name).toBe('fireRate');
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
    expect(metrics.burstDps).toBeCloseTo(265 * 1.9 * (33 / 32) * 8, 9);
  });

  it('names the modules that made each factor', () => {
    const metrics = measureBuild({ modules: [SERRATION, SPLIT_CHAMBER] });
    expect(sourcesOf(metrics, 'base')).toEqual(['serration']);
    expect(sourcesOf(metrics, 'multishot')).toEqual(['split-chamber']);
    expect(sourcesOf(metrics, 'fireRate')).toEqual([]);
  });

  it('averages a factor over the parts the shots hit: 3x on the head and 1x on the body is 2x', () => {
    const metrics = measureBuild({ scenario: ON_HEAD_AND_BODY });
    expect(factorOf(metrics, 'bodyPart').value).toBeCloseTo(2, 12);
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
  });

  it('weighs a factor of each type by what the types deal before it: 1.5x on Impact alone', () => {
    const metrics = measureBuild({ enemies: [enemy], scenario: ON_GRINEER });
    const shares = must(metrics.trace[0], 'A hit').factors.filter(({ name }) => name === 'share');
    const all = shares.reduce((sum, { value }) => sum + value, 0);
    const weak = shares.reduce((sum, { type, value }) => sum + (type === 'impact' ? value : 0), 0);
    expect(factorOf(metrics, 'vulnerability').value).toBeCloseTo((all + 0.5 * weak) / all, 12);
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
  });

  it('gives a factor below 1, armor, a share below 0, and the shares add up to 1', () => {
    const armored = { ...enemy, id: 'armored', baseArmor: 1000 };
    const scenario = { enemy: { id: 'armored', level: 1, steelPath: false, modifiers: [] } };
    const metrics = measureBuild({ modules: [SERRATION], enemies: [armored], scenario });
    const armor = factorOf(metrics, 'armor');
    expect(armor.value).toBeLessThan(1);
    expect(armor.share).toBeLessThan(0);
    expect(metrics.burstFactors[0]?.share).toBe(0);
    const shares = metrics.burstFactors.reduce((sum, { share }) => sum + share, 0);
    expect(shares).toBeCloseTo(1, 12);
  });

  it('adds what extra hits deal as a factor of their own, a module’s part its bonus: 30%', () => {
    const spawn = { id: 'lash', pct: 0.3, damageType: 'toxin', procRule: 'always' };
    const lash = mod('lash', [], {
      spawns: [{ ...spawn, critRule: 'never', factionRule: 'again' }],
    });
    const attacks = [attackOf('normal', { damage: { impact: 100 }, critChance: 0 })];
    const metrics = measureBuild({ attacks, modules: [lash] });
    const extraHits = factorOf(metrics, 'extraHits');
    expect(extraHits.value).toBeCloseTo(1.3, 12);
    const [lashed, ...rest] = extraHits.effects;
    expect(rest).toEqual([]);
    expect(lashed?.source).toEqual({ id: 'lash', name: 'lash' });
    expect(lashed?.value).toBeCloseTo(0.3, 12);
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
  });

  it('is 1 for extra hits a build has none of', () => {
    expect(factorOf(measureBuild(), 'extraHits')).toEqual(
      expect.objectContaining({ value: 1, effects: [], share: 0 }),
    );
  });

  it('is 0 where the shot doesn’t get to the target, and 1 after it, with no shares', () => {
    const metrics = measureBuild({ attacks: [attackOf('normal', { range: 5 })] });
    const after = metrics.burstFactors.slice(
      metrics.burstFactors.findIndex(({ name }) => name === 'range') + 1,
      -1,
    );
    expect([metrics.burstDps, productOf(metrics), factorOf(metrics, 'range').value]).toEqual([
      0, 0, 0,
    ]);
    expect(after.map(({ value }) => value)).toEqual(after.map(() => 1));
    expect(metrics.burstFactors.every(({ share }) => share === 0)).toBe(true);
  });
});

describe('the fire rate of burst DPS (BIBLE §9)', () => {
  const FAST = mod('fast', [add('fireRate', 0.5)]);
  const RELOAD = mod('reload', [add('reload', 1)]);

  it('is a burst’s shots a second, at its fire rate and the delay it speeds: 3 ÷ (1 ÷ 7.5 + 2 × 0.061 ÷ 1.5)', () => {
    const burst = { trigger: 'burst', fireRate: 5, burstCount: 3, burstDelay: 0.061 };
    const metrics = measureBuild({ attacks: [attackOf('burst', burst)], modules: [FAST] });
    expect(factorOf(metrics, 'fireRate').value).toBeCloseTo(3 / (1 / 7.5 + (2 * 0.061) / 1.5), 12);
    expect(sourcesOf(metrics, 'fireRate')).toEqual(['fast']);
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
  });

  it('is a bow’s charge, which fire rate speeds, and its reload: 1 ÷ (0.5 ÷ 1.5 + 2 s ÷ 2)', () => {
    const bow = { trigger: 'charge', chargeTime: 0.5, afterCharge: 'reload' };
    const metrics = measureBuild({
      attacks: [attackOf('charged', bow)],
      modules: [FAST, RELOAD],
    });
    expect(factorOf(metrics, 'fireRate').value).toBeCloseTo(1 / (0.5 / 1.5 + 1), 12);
    expect(sourcesOf(metrics, 'fireRate')).toEqual(['fast', 'reload']);
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
  });
});

describe('a stance’s burst DPS as a chain (BIBLE §12)', () => {
  /** A heavy blade that swings once a second, 3 s for the test stance's two swings. */
  const metrics = measureBuild({
    attacks: [attackOf('normal', { fireRate: 1, ammoCost: 0, statusChance: 0 })],
    weaponChange: {
      melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
    },
    build: { stance: { id: 'test-stance', combo: 'neutral' } },
  });

  it('is a swing on average at its swings a second: the combo’s DPS', () => {
    const combo = must(metrics.stance, 'The combo');
    expect(metrics.burstDps).toBe(combo.dps);
    expect(factorOf(metrics, 'fireRate').value).toBeCloseTo(2 / 3, 12);
    expect(factorOf(metrics, 'base').value).toBeCloseTo(300 / 2, 9);
    expect(productOf(metrics)).toBeCloseTo(metrics.burstDps, 9);
  });
});
