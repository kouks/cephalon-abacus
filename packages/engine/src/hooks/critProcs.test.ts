import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { mod } from '@/testing/build';
import { attackOf, BLAST, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

import { hunterMunitions } from './critProcs';

const context = (change: object = {}) => ({
  stacks: new Map<string, number>(),
  basesOf: new Map<string, readonly string[]>(),
  pellets: 1,
  fireRate: 8,
  weakPoint: false,
  attackTags: new Set<string>(),
  share: 1,
  added: new Map<string, number>(),
  assumptions: DEFAULT_ASSUMPTIONS,
  ...change,
});

const countOf = (change: object = {}) => hunterMunitions(context(change))[0]?.count ?? 0;

const MUNITIONS = mod('hunter-munitions', [], {
  rank: { max: 5, perRank: 'linear' },
  hooks: ['mod.hunter-munitions'],
});
const BLEEDING = mod('internal-bleeding', [], { hooks: ['mod.internal-bleeding'] });

/** A rifle of Impact alone, which never procs Slash itself, crits doubling it. */
const RIFLE = { damage: { impact: 100 }, statusChance: 0, critMultiplier: 2 };
const CRITS = ['canHeadshot', 'canCrit'];

const hitOf = (change: object, modules = [MUNITIONS]) => {
  const attacks = [attackOf('normal', { ...RIFLE, flags: CRITS, ...change })];
  const build = { modules: modules.map(({ id }) => ({ moduleId: id })) };
  return must(measureBuild({ attacks, modules, build }).trace[0], 'A hit');
};

const bleedIn = ({ procs }: HitTrace) => procs.find(({ status }) => status === 'bleed')?.count ?? 0;

const bleedDots = ({ dots }: HitTrace) => dots.filter(({ status }) => status === 'bleed');

describe('Hunter Munitions (its page, ABA-512)', () => {
  it('gives a crit a 30% chance of a Slash proc, by the rank', () => {
    expect(hunterMunitions(context())).toEqual([{ among: ['bleed'], count: 0.3 }]);
    expect(countOf({ share: 0.5 })).toBeCloseTo(0.15, 12);
  });

  it('makes one Slash with Internal Bleeding’s: 79% and 54.5% on a crit with Impact', () => {
    expect(0.7 + countOf({ added: new Map([['bleed', 0.7]]) })).toBeCloseTo(0.79, 12);
    expect(0.35 + countOf({ added: new Map([['bleed', 0.35]]) })).toBeCloseTo(0.545, 12);
    expect(countOf({ added: new Map([['bleed', 1]]) })).toBe(0);
  });

  it('hunter munitions at 50% crit chance gives 0.15 Slash procs, each of a crit', () => {
    const hit = hitOf({ critChance: 0.5 });
    expect(bleedIn(hit)).toBeCloseTo(0.15, 12);
    expect(hit.hooks).toEqual([{ id: 'mod.hunter-munitions', fields: ['procs'] }]);
    const dots = bleedDots(hit);
    expect(
      dots.map(({ tier, chance, made }) => [tier, chance, Number(made.tier.toFixed(3))]),
    ).toEqual([[1, 1, 2]]);
    expect(dots.reduce((sum, { count, chance }) => sum + count * chance, 0)).toBeCloseTo(0.15, 12);
  });

  it('gives none at no crit chance, and orange crits as likely as they are among the crits', () => {
    expect(bleedIn(hitOf({ critChance: 0 }))).toBe(0);
    expect(bleedDots(hitOf({ critChance: 0 }))).toEqual([]);
    const orange = hitOf({ critChance: 1.5 });
    expect(bleedIn(orange)).toBeCloseTo(0.3, 12);
    expect(bleedDots(orange).map(({ tier, chance }) => [tier, chance])).toEqual([
      [1, 0.5],
      [2, 0.5],
    ]);
  });

  it('with internal bleeding, a crit with impact below 2.5 fire rate procs slash 79% of the time', () => {
    const hit = hitOf({ critChance: 1, statusChance: 1, fireRate: 2 }, [MUNITIONS, BLEEDING]);
    expect(bleedIn(hit)).toBeCloseTo(0.79, 12);
  });

  it('procs on the direct hit and on the explosion of an exploding shot', () => {
    const grenade = attackOf('grenade', {
      ...RIFLE,
      flags: CRITS,
      critChance: 0.5,
      linkedAttacks: ['blast'],
    });
    const blast = { ...BLAST, statusChance: 0, flags: ['isAoE', 'canCrit'], critChance: 0.5 };
    const build = { modules: [{ moduleId: MUNITIONS.id }] };
    const { trace } = measureBuild({ attacks: [grenade, blast], modules: [MUNITIONS], build });
    expect(trace.map(bleedIn)).toEqual([0.15, 0.15]);
  });

  it('procs Slash in a Monte Carlo fight on drawn crits alone', () => {
    const attacks = [attackOf('normal', { ...RIFLE, flags: CRITS, critChance: 0.5 })];
    const build = { modules: [{ moduleId: MUNITIONS.id }] };
    const scenario = { duration: 2, mode: 'montecarlo', seed: 3, runs: 1 };
    const { trace } = simulateBuild({ attacks, modules: [MUNITIONS], build, scenario });
    const slashed = trace.filter((hit) => bleedIn(hit) > 0);
    expect(slashed.length).toBeGreaterThan(0);
    expect(slashed.every(({ critTier }) => critTier === 1)).toBe(true);
    expect(trace.some((each) => each.critTier === 1 && bleedIn(each) === 0)).toBe(true);
  });
});
