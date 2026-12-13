import { describe, expect, it } from 'vitest';

import { enemy } from '@abacus/data/testing/fixtures';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** Xata's Whisper at its base strength: 26% as Void, set off by detonations too, or not. */
const whisperOf = (isOffDetonations = true) =>
  mod('whisper', [], {
    spawns: [
      {
        id: 'whisper',
        pct: 0.26,
        damageType: 'void',
        procRule: 'never',
        critRule: 'never',
        factionRule: 'again',
        ...(isOffDetonations ? { offDetonations: true } : {}),
      },
    ],
  });

/** The wiki's Blast page: Thermite Rounds, Rime Rounds, Stormbringer and Primed Bane, in order. */
const MODS = [
  mod('thermite', [add('damage.element.heat', 0.6)]),
  mod('rime', [add('damage.element.cold', 0.6)]),
  mod('stormbringer', [add('damage.element.electricity', 0.9)]),
  mod('primed-bane', [add('damage.faction.grineer', 0.55)]),
];

/** 100 a bullet, sure to proc, one shot, at a Grineer that lives through it. */
const SHOT = attackOf('normal', {
  damage: { puncture: 100 },
  critChance: 0,
  statusChance: 1,
  fireRate: 0.01,
});
const TARGET = { ...enemy, id: 'target', baseHealth: 1e9 };

const fightWith = (whisper: ReturnType<typeof whisperOf>) =>
  simulateBuild({
    attacks: [SHOT],
    modules: [...MODS, whisper],
    enemies: [TARGET],
    scenario: {
      duration: 2,
      enemy: { id: 'target', level: 1, steelPath: false, modifiers: [] },
    },
  });

const totalOf = ({ perType }: HitTrace) =>
  [...perType.values()].reduce((sum, value) => sum + value, 0);

const extrasAt = (trace: readonly HitTrace[], from: number) =>
  trace.filter(({ extraOf, t }) => extraOf !== undefined && t >= from);

describe('Xata’s Whisper off Blast detonations (the wiki’s Blast page)', () => {
  it('makes the shot’s extra hit as any other: 0.26 × 479.5 × 1.55, the wiki’s 480.5 quantized', () => {
    const [extra] = extrasAt(fightWith(whisperOf()).trace, 0);
    expect(extra?.t).toBe(0);
    expect(extra && totalOf(extra)).toBeCloseTo(
      0.26 * 100 * (1 + 38 / 32 + 29 / 32) * 1.55 * 1.55,
      6,
    );
  });

  it('makes one off each detonation, with the elemental bonuses: 0.26 × 72.075 × 1.55 × 3.1', () => {
    const [extra] = extrasAt(fightWith(whisperOf()).trace, 1);
    expect(extra?.t).toBeCloseTo(1.5, 9);
    expect(extra && totalOf(extra)).toBeCloseTo(0.26 * 72.075 * 1.55 * 3.1, 3);
  });

  /** A Strun Prime build at 156% made each of them double the enemy's health (ABA-355). */
  it.each([
    ['expected value', {}],
    ['Monte Carlo', { mode: 'montecarlo', seed: 1, run: 0 }],
  ])('lands white, and only takes health off, at 156% crit chance, in %s', (_, mode) => {
    const flags = ['canHeadshot', 'canCrit'];
    const blast = attackOf('normal', { damage: { blast: 100 }, statusChance: 1, critChance: 1.56 });
    const { trace, timeline } = simulateBuild({
      attacks: [{ ...blast, fireRate: 0.01, flags }],
      modules: [whisperOf()],
      enemies: [TARGET],
      scenario: {
        duration: 2,
        enemy: { id: 'target', level: 1, steelPath: false, modifiers: [] },
        ...mode,
      },
    });
    const extras = extrasAt(trace, 1);
    expect(extras.length).toBeGreaterThan(0);
    expect(extras.map(({ critTier }) => critTier)).toEqual(extras.map(() => 0));
    const health = timeline.layers.health.map(({ value }) => value);
    expect(health.slice(1).every((value, index) => value <= (health[index] ?? 0))).toBe(true);
  });

  it('makes none off detonations for a spawn they don’t set off', () => {
    const lash = whisperOf(false);
    expect(extrasAt(fightWith(lash).trace, 1)).toEqual([]);
  });

  it('lands in the shield gate’s window when its detonation breaks shields (T-49)', () => {
    const blast = attackOf('normal', { damage: { blast: 100 }, statusChance: 1, fireRate: 0.01 });
    const shielded = { ...enemy, id: 'shielded', baseShield: 140, baseHealth: 1e9 };
    const { trace } = simulateBuild({
      attacks: [blast],
      modules: [whisperOf()],
      enemies: [shielded],
      scenario: {
        duration: 2,
        enemy: { id: 'shielded', level: 1, steelPath: false, modifiers: [] },
      },
    });
    const [extra] = extrasAt(trace, 1);
    const gate = extra?.factors.find(({ name }) => name === 'gate');
    expect(gate?.value).toBeCloseTo(0.05, 12);
  });

  it('is left out of the closed form, which warns', () => {
    const { warnings } = measureBuild({ attacks: [SHOT], modules: [...MODS, whisperOf()] });
    expect(warnings).toContainEqual({
      code: 'leftOut',
      attackId: 'normal',
      what: 'detonationExtras',
    });
  });
});
