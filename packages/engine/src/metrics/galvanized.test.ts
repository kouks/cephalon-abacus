import { describe, expect, it } from 'vitest';

import { add, GALVANIZED_APTITUDE, mod, SERRATION } from '@/testing/build';
import { attackOf, BLAST, measureBuild, simulateBuild } from '@/testing/metrics';

const HORNET_STRIKE = mod('hornet-strike', [add('damage.base', 2.2)]);

/** The test rifle without procs. */
const PLAIN = attackOf('normal', { statusChance: 0 });

const DUMMY = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

/** Every switch on: the kill stacks at their most. */
const ON = { conditionals: { all: 'on', overrides: [] } };

/** Statuses that leave the test rifle's hits alone, so only the Galvanized bonus changes them. */
const onEnemy = (count: number) => ({
  enemy: {
    ...DUMMY,
    statuses: Object.fromEntries(['knockback', 'corrosion'].slice(0, count).map((id) => [id, 1])),
  },
});

type Setup = {
  readonly count?: number;
  readonly modules?: readonly { readonly id: string }[];
  readonly attack?: object;
};

/** A shot as the wiki's examples count it: on a weapon of 100 base damage. */
const onHundred = ({ count = 0, modules = [], attack = PLAIN }: Setup) =>
  (100 *
    measureBuild({ attacks: [attack], modules, build: ON, scenario: onEnemy(count) }).perShot) /
  measureBuild({ attacks: [attack] }).perShot;

describe('the Galvanized mods (the wiki’s Galvanized Aptitude, Savvy and Shot pages)', () => {
  it.each([
    { name: 'Serration', damage: SERRATION, count: 0, shown: 265 },
    { name: 'Serration', damage: SERRATION, count: 1, shown: 345 },
    { name: 'Serration', damage: SERRATION, count: 2, shown: 425 },
    { name: 'Hornet Strike', damage: HORNET_STRIKE, count: 0, shown: 320 },
    { name: 'Hornet Strike', damage: HORNET_STRIKE, count: 1, shown: 400 },
    { name: 'Hornet Strike', damage: HORNET_STRIKE, count: 2, shown: 480 },
  ])('at 2 stacks, add to $name: 100 base on $count status types is $shown', (row) => {
    const { damage, count, shown } = row;
    expect(onHundred({ count, modules: [damage, GALVANIZED_APTITUDE] })).toBeCloseTo(shown, 9);
  });

  it('name themselves in the base factor', () => {
    const modules = [GALVANIZED_APTITUDE];
    const { trace } = measureBuild({ modules, build: ON, scenario: onEnemy(1) });
    const base = trace[0]?.factors.find(({ name }) => name === 'base');
    expect(base?.effects.map(({ source }) => source.id)).toEqual(['galvanized-aptitude']);
  });

  it('multiply with damage mods where the attack says (the wiki: 100 × 2.65 × 1.8)', () => {
    const attack = { ...PLAIN, gunCOMode: 'multiplicative' };
    const modules = [SERRATION, GALVANIZED_APTITUDE];
    expect(onHundred({ count: 1, modules, attack })).toBeCloseTo(477, 9);
  });

  it('add a share where the attack says, as a charged bow does of its uncharged base', () => {
    const attack = { ...PLAIN, gunCOMode: { partial: 0.5 } };
    const modules = [SERRATION, GALVANIZED_APTITUDE];
    expect(onHundred({ count: 1, modules, attack })).toBeCloseTo(305, 9);
  });

  it('leave out AoE', () => {
    const modules = [GALVANIZED_APTITUDE];
    expect(onHundred({ count: 2, modules, attack: BLAST })).toBeCloseTo(100, 9);
  });
});

const sum = (types: ReadonlyMap<string, number> | undefined) =>
  [...(types?.values() ?? [])].reduce((total, each) => total + each, 0);

describe('the Galvanized mods in a fight', () => {
  /** Three pellets, each sure to Knockback. */
  const PELLETS = { ...PLAIN, multishot: 3, forcedProcs: [{ status: 'knockback', count: 1 }] };

  it('leave out the status a pellet inflicts, and count it for the pellets after it', () => {
    const fought = (modules: readonly { readonly id: string }[]) =>
      simulateBuild({ attacks: [PELLETS], modules, build: ON, scenario: { duration: 0.1 } }).trace;
    const plain = fought([]);
    const trace = fought([SERRATION, GALVANIZED_APTITUDE]);
    const shown = trace.map(
      ({ perType }, pellet) => (100 * sum(perType)) / sum(plain[pellet]?.perType),
    );
    expect(trace.map(({ statusTypes }) => statusTypes)).toEqual([0, 1, 1]);
    expect(shown.map((each) => Math.round(each))).toEqual([265, 345, 345]);
  });
});
