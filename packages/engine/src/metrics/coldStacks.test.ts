import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, BLAST, measureBuild, simulateBuild } from '@/testing/metrics';

/** Secondary Shiver: +45% base damage a Cold stack on the enemy, not on AoE (its wiki page). */
const SHIVER = mod('secondary-shiver', [
  {
    ...add('damage.base', { value: 0.45, times: ['stacksOf:cold'] }),
    filter: { exceptTags: ['isAoE'] },
  },
]);

/** Melee Careen: x2.5 at 10 Cold stacks, a multiplier of its own (its wiki page). */
const CAREEN = mod('melee-careen', [
  {
    bucket: 'damage.final.careen',
    op: 'MULTIPLY',
    value: { value: 1.5, times: ['stacksOf:cold'], over: 9, max: 1.5 },
  },
]);
const PRESSURE_POINT = mod('pressure-point', [add('damage.base', 1.2)]);

/** The test rifle without procs, so only the arcanes change its hits. */
const PLAIN = attackOf('normal', { statusChance: 0 });

const DUMMY = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

type Setup = {
  readonly cold?: number;
  readonly modules?: readonly { readonly id: string }[];
  readonly attacks?: readonly object[];
};

const measured = ({ cold = 0, modules = [], attacks = [PLAIN] }: Setup) =>
  measureBuild({
    attacks,
    modules,
    scenario: { enemy: { ...DUMMY, ...(cold === 0 ? {} : { statuses: { freeze: cold } }) } },
  });

/** What the modules multiply a shot by, against the same Cold stacks without them. */
const gainOf = (setup: Setup, without: readonly { readonly id: string }[] = []) =>
  measured(setup).perShot / measured({ ...setup, modules: without }).perShot;

const damageOf = ({ perType }: HitTrace) => [...perType.values()].reduce((sum, each) => sum + each);

describe('Secondary Shiver (the wiki’s page, ABA-310)', () => {
  it.each([0, 4, 10])('adds 45%% base damage for each of %i Cold stacks', (cold) => {
    expect(gainOf({ cold, modules: [SHIVER] })).toBeCloseTo(1 + 0.45 * cold, 12);
  });

  it('adds up with Pressure Point: 1 + 1.2 + 0.45 × 10', () => {
    const both = [SHIVER, PRESSURE_POINT];
    expect(gainOf({ cold: 10, modules: both }, [PRESSURE_POINT])).toBeCloseTo(6.7 / 2.2, 12);
  });

  it('leaves out radial damage', () => {
    expect(gainOf({ cold: 10, modules: [SHIVER], attacks: [BLAST] })).toBe(1);
  });

  it('counts the Cold its own hits put on the enemy in a fight, from the next hit', () => {
    const cold = { ...PLAIN, forcedProcs: [{ status: 'freeze', count: 1 }] };
    const fight = (modules: readonly { readonly id: string }[]) =>
      simulateBuild({ attacks: [cold], modules, scenario: { duration: 0.3 } }).trace.map(damageOf);
    const gains = fight([SHIVER]).map((damage, index) => damage / (fight([])[index] ?? 1));
    expect(gains.slice(0, 3).map((gain) => gain.toFixed(2))).toEqual(['1.00', '1.45', '1.90']);
  });
});

describe('Melee Careen (the wiki’s page, ABA-310)', () => {
  it('deals x2.5 on 10 Cold stacks or more, and nothing more below', () => {
    expect(gainOf({ cold: 9, modules: [CAREEN] })).toBe(1);
    expect(gainOf({ cold: 10, modules: [CAREEN] })).toBeCloseTo(2.5, 12);
  });

  it('counts 10 stacks there as often as the stacks past 9 in expected value', () => {
    expect(gainOf({ cold: 9.5, modules: [CAREEN] })).toBeCloseTo(1.75, 12);
  });

  it('traces the Cold stacks it read (ABA-340)', () => {
    const [hit] = measured({ cold: 10, modules: [CAREEN] }).trace;
    const careen = hit?.factors.find(({ name }) => name === 'final.careen');
    expect(careen?.effects.map(({ read }) => read)).toEqual([
      { what: 'stacksOf:cold', amount: 10 },
    ]);
  });

  it('multiplies with Pressure Point rather than adding to it', () => {
    const both = [CAREEN, PRESSURE_POINT];
    expect(gainOf({ cold: 10, modules: both }, [PRESSURE_POINT])).toBeCloseTo(2.5, 12);
  });
});
