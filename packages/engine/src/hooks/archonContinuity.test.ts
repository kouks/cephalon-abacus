import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

import { archonContinuity } from './archonContinuity';

const context = (attackTags: readonly string[], added: readonly (readonly [string, number])[]) => ({
  stacks: new Map<string, number>(),
  basesOf: new Map<string, readonly string[]>(),
  pellets: 1,
  fireRate: 8,
  weakPoint: false,
  attackTags: new Set(attackTags),
  share: 1,
  assumptions: DEFAULT_ASSUMPTIONS,
  added: new Map(added),
});

const EXALTED = ['secondary', 'POWER_WEAPON'];
const toxin = (count: number) => ({ status: 'poison', count });

describe('Archon Continuity (its page, ABA-637)', () => {
  it('gives an exalted weapon’s hit one Corrosive proc, however many Toxin procs it has', () => {
    const corrosive = (count: number) => [{ among: ['corrosion'], count }];
    expect(archonContinuity(context(EXALTED, []), [toxin(0.4)])).toEqual(corrosive(0.4));
    expect(archonContinuity(context(EXALTED, []), [toxin(3)])).toEqual(corrosive(1));
    expect(archonContinuity(context(EXALTED, [['poison', 1]]), [])).toEqual(corrosive(1));
  });

  it('gives none without Toxin, nor to a weapon that isn’t exalted', () => {
    expect(archonContinuity(context(EXALTED, []), [{ status: 'ignite', count: 1 }])).toEqual([]);
    expect(archonContinuity(context(['secondary'], []), [toxin(1)])).toEqual([]);
  });

  const CONTINUITY = mod('archon-continuity', [], { hooks: ['mod.archon-continuity'] });
  const ENCUMBER = mod('secondary-encumber', [], { hooks: ['arcane.secondary-encumber'] });

  const corrosiveOf = (damage: Readonly<Record<string, number>>, modules = [CONTINUITY]) => {
    const attacks = [attackOf('normal', { damage, statusChance: 1 })];
    const weaponChange = { compatTags: ['POWER_WEAPON'] };
    const [hit] = measureBuild({ attacks, modules, weaponChange }).trace;
    return hit?.procs.find(({ status }) => status === 'corrosion')?.count ?? 0;
  };

  it('adds its Corrosive to a hit’s procs only while it is on', () => {
    expect(corrosiveOf({ toxin: 100 })).toBe(1);
    expect(corrosiveOf({ toxin: 100 }, [])).toBe(0);
  });

  it('counts the Toxin Secondary Encumber adds, whichever of the two comes first', () => {
    const random = 0.24 / 13;
    expect(corrosiveOf({ impact: 100 }, [ENCUMBER])).toBeCloseTo(random, 12);
    expect(corrosiveOf({ impact: 100 }, [ENCUMBER, CONTINUITY])).toBeCloseTo(2 * random, 12);
    expect(corrosiveOf({ impact: 100 }, [CONTINUITY, ENCUMBER])).toBeCloseTo(2 * random, 12);
  });
});
