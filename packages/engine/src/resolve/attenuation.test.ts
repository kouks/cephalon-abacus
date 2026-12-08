import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { EnemyStat, EnemyStats } from '@/enemy/scaleEnemy';
import { factorOf, hit, LAYER_RULES } from '@/testing/hit';

import type { Cap } from './attenuation';
import { capOf, shareLeft } from './attenuation';
import type { Defence } from './defence';

const stat = (value: number): EnemyStat => ({ value, terms: [] });

const statsWith = (health: number): EnemyStats => ({
  level: 117,
  health: stat(health),
  shield: stat(0),
  armor: stat(0),
  overguard: stat(0),
});

const capped = (attenuation: Cap): Defence => ({
  layer: 'health',
  armor: 0,
  rules: LAYER_RULES,
  left: { overguard: 0, shield: 0, health: 1e9 },
  attenuation,
});

/** The test rifle's white hit. */
const WHITE = 103.125;

/** Reinhard's curve on a trigger of this many pellets. */
const curve = (damage: number, cap: number, pellets = 1) =>
  (damage * cap) / (damage * pellets + cap);

describe('attenuation per trigger (BIBLE §10)', () => {
  it('the Hemocyte page’s worked example: 12,000 on 2 pellets at 5% of 2,472,207 is 10,049', () => {
    const cap = capOf({ perTrigger: { ofHealth: 0.05 } }, statsWith(2_472_207));
    expect(cap.perTrigger).toBeCloseTo(123_610.35, 2);
    expect(Math.round(12_000 * shareLeft(cap, 12_000, 2))).toBe(10_049);
  });

  it('a cap in damage stays as it is, with no shotgun share unless the enemy has one', () => {
    expect(capOf({ perTrigger: 1_000_000 }, statsWith(9000))).toEqual({
      perTrigger: 1_000_000,
      shotgun: 1,
    });
  });

  it('caps each crit tier on its own, and names the share it leaves of the expected hit', () => {
    const plain = hit();
    const result = hit({ defence: capped({ perTrigger: 100, shotgun: 1 }) });
    const [white, yellow] = result.tiers;
    const yellowBefore = must(plain.tiers[1], 'A yellow tier').total;
    expect(white?.total).toBeCloseTo(curve(WHITE, 100), 9);
    expect(yellow?.total).toBeCloseTo(curve(yellowBefore, 100), 9);
    const expected = result.tiers.reduce((sum, { chance, total }) => sum + chance * total, 0);
    expect(result.total).toBeCloseTo(expected, 9);
    expect(factorOf(result, 'attenuation').value).toBeCloseTo(expected / plain.total, 9);
  });

  it('counts a trigger of more than one pellet at the shotgun’s share', () => {
    const defence = capped({ perTrigger: 100, shotgun: 0.8 });
    const result = hit({ attack: { multishot: 2 }, defence });
    expect(result.tiers[0]?.total).toBeCloseTo(curve(WHITE, 100, 1.6), 9);
  });

  it('leaves a hit with no cap alone', () => {
    expect(hit().trace.factors.some(({ name }) => name === 'attenuation')).toBe(false);
  });

  it('caps a tick as a trigger of one', () => {
    const attack = { damage: { gas: 40 }, statusChance: 1, critChance: 0 };
    const dot = hit({ attack, defence: capped({ perTrigger: 20.5, shotgun: 1 }) }).trace.dots[0];
    expect(dot?.damage).toBeCloseTo(curve(20.5, 20.5), 9);
    expect(dot?.factors.find(({ name }) => name === 'attenuation')?.value).toBeCloseTo(0.5, 9);
  });
});
