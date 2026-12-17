import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

import { debilitate } from './debilitate';

const PRIMARY_DEBILITATE = mod('primary-debilitate', [], {
  hooks: ['arcane.primary-debilitate'],
});

/** The test rifle as Corrosive alone, every hit a proc. */
const CORROSIVE = attackOf('normal', { damage: { corrosive: 100 }, statusChance: 1 });

const DUMMY = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

const onCorrosion = (stacks: number) => ({
  attacks: [CORROSIVE],
  modules: [PRIMARY_DEBILITATE],
  scenario: { enemy: { ...DUMMY, statuses: { corrosion: stacks } } },
});

const BASES = new Map([['corrosion', ['tesla-chain', 'poison']]]);

const context = (stacks: number, assumptions = DEFAULT_ASSUMPTIONS) => ({
  stacks: new Map([['corrosion', stacks]]),
  basesOf: BASES,
  pellets: 1,
  fireRate: 1,
  weakPoint: false,
  attackTags: new Set<string>(),
  share: 1,
  assumptions,
});

describe('Primary Debilitate (the wiki’s Primary Debilitate page, ABA-291)', () => {
  it('adds one of a combined status’s base statuses when it lands on 10 stacks of it', () => {
    const procs = [{ status: 'corrosion', count: 2 }];
    expect(debilitate(context(10), procs)).toEqual([
      { among: ['tesla-chain', 'poison'], count: 2, onExtraHit: true },
    ]);
    expect(debilitate(context(9), procs)).toEqual([]);
  });

  it('adds nothing for a base status, and the first base where it doesn’t pick at random', () => {
    expect(debilitate(context(10), [{ status: 'poison', count: 1 }])).toEqual([]);
    const fixed = { ...DEFAULT_ASSUMPTIONS, debilitatePicksAtRandom: false };
    const procs = [{ status: 'corrosion', count: 1 }];
    expect(debilitate(context(10, fixed), procs)).toEqual([
      { among: ['tesla-chain'], count: 1, onExtraHit: true },
    ]);
  });

  it('counts 10 stacks as there as often as expected stacks pass 9', () => {
    const [added] = debilitate(context(9.25), [{ status: 'corrosion', count: 1 }]);
    expect(added?.count).toBeCloseTo(0.25, 12);
  });

  it('primary debilitate gives a Corrosive hit on 10 Corrosion stacks half an Electricity and half a Toxin proc', () => {
    const [hit] = measureBuild(onCorrosion(10)).trace;
    expect(hit?.procs).toEqual([
      { status: 'corrosion', count: 1 },
      { status: 'tesla-chain', count: 0.5 },
      { status: 'poison', count: 0.5 },
    ]);
    expect(hit?.hooks).toEqual([{ id: 'arcane.primary-debilitate', fields: ['procs'] }]);
    expect(hit?.dots.map(({ status }) => status)).toEqual(
      expect.arrayContaining(['tesla-chain', 'poison']),
    );
  });

  it('seeds its statuses on an extra hit, which counts faction once more: T-110’s Primed Bane ticks', () => {
    const bane = mod('primed-bane', [add('damage.faction.all', 0.55)]);
    const setup = onCorrosion(10);
    const [hit] = measureBuild({ ...setup, modules: [...setup.modules, bane] }).trace;
    const white = (status: string) =>
      hit?.dots.find((dot) => dot.status === status && dot.tier === 0);
    expect(white('poison')?.extraFaction).toBeCloseTo(1.55, 12);
    // The test rifle's base 100, with faction once as the hit's own procs' seeds have it, and once more.
    expect(white('poison')?.seed).toBeCloseTo(100 * 1.55 * 1.55, 9);
  });

  it('gives nothing below 10 stacks, nor without the arcane', () => {
    const [below] = measureBuild(onCorrosion(9)).trace;
    expect(below?.procs).toEqual([{ status: 'corrosion', count: 1 }]);
    expect(below).not.toHaveProperty('hooks');
    const { scenario, attacks } = onCorrosion(10);
    const [without] = measureBuild({ scenario, attacks }).trace;
    expect(without?.procs).toEqual([{ status: 'corrosion', count: 1 }]);
  });

  it('starts in a fight once the hits have put 10 Corrosion stacks on the enemy', () => {
    const { trace } = simulateBuild({ attacks: [CORROSIVE], modules: [PRIMARY_DEBILITATE] });
    expect(trace[0]?.procs).toEqual([{ status: 'corrosion', count: 1 }]);
    expect(trace.at(-1)?.procs.map(({ status }) => status)).toEqual([
      'corrosion',
      'tesla-chain',
      'poison',
    ]);
    expect(trace.at(-1)?.hooks).toEqual([{ id: 'arcane.primary-debilitate', fields: ['procs'] }]);
  });
});
