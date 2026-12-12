import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** Cascadia Empowered: 750 of each status's own type for each the hit inflicts (its wiki page). */
const EMPOWERED = mod('cascadia-empowered', [], {
  spawns: [
    {
      id: 'cascadia-empowered',
      pct: 1,
      flat: 750,
      damageType: 'proc',
      procRule: 'never',
      critRule: 'never',
      factionRule: 'once',
    },
  ],
});

/** 100 Impact a hit, no crits, a sure Impact proc. */
const IMPACT = attackOf('normal', { damage: { impact: 100 }, critChance: 0, statusChance: 1 });

const totalOf = ({ perType }: HitTrace) =>
  [...perType.values()].reduce((sum, value) => sum + value, 0);

const extrasOf = (trace: readonly HitTrace[]) =>
  trace.filter(({ extraOf }) => extraOf !== undefined);

const TARGET = { ...enemy, id: 'target', baseHealth: 1000 };
const ON_TARGET = { enemy: { id: 'target', level: 1, steelPath: false, modifiers: [] } };

describe('an extra hit for each proc (the wiki’s Cascadia Empowered page, ABA-306)', () => {
  it('cascadia empowered deals 750 Impact for a hit’s Impact proc', () => {
    const extras = extrasOf(measureBuild({ attacks: [IMPACT], modules: [EMPOWERED] }).trace);
    expect(extras.map(({ perType }) => [...perType.keys()])).toEqual([['impact']]);
    expect(extras.map(totalOf)).toEqual([750]);
  });

  it('makes one as likely as the proc: half of one at 50% status chance', () => {
    const half = { ...IMPACT, statusChance: 0.5 };
    const { trace } = measureBuild({ attacks: [half], modules: [EMPOWERED] });
    const [hit] = trace;
    expect(hit?.procs).toEqual([{ status: 'knockback', count: 0.5 }]);
    expect(extrasOf(trace)).toHaveLength(1);
  });

  it('takes none of the weapon’s bonuses but faction, which it counts once', () => {
    const serration = mod('serration', [add('damage.base', 1.65)]);
    const bane = mod('bane', [add('damage.faction.grineer', 0.3)]);
    const plain = { attacks: [IMPACT], enemies: [TARGET], scenario: ON_TARGET };
    const extraOf = (modules: readonly { readonly id: string }[]) =>
      must(extrasOf(measureBuild({ ...plain, modules }).trace)[0], 'The extra hit');
    const ratio = totalOf(extraOf([serration, bane, EMPOWERED])) / totalOf(extraOf([EMPOWERED]));
    expect(ratio).toBeCloseTo(1.3, 12);
  });

  it('makes none for a hit that procs nothing', () => {
    const none = { ...IMPACT, statusChance: 0 };
    expect(extrasOf(measureBuild({ attacks: [none], modules: [EMPOWERED] }).trace)).toEqual([]);
  });

  it('comes in a fight with each shot’s proc: 750 each', () => {
    const { trace } = simulateBuild({
      attacks: [{ ...IMPACT, fireRate: 2 }],
      modules: [EMPOWERED],
      scenario: { duration: 1.9 },
    });
    expect(extrasOf(trace).map(totalOf)).toEqual([750, 750, 750, 750]);
  });
});
