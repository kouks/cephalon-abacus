import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

import { archonVitality } from './archonVitality';

const context = (attackTags: readonly string[]) => ({
  stacks: new Map<string, number>(),
  basesOf: new Map<string, readonly string[]>(),
  pellets: 1,
  fireRate: 8,
  weakPoint: false,
  attackTags: new Set(attackTags),
  share: 1,
  assumptions: DEFAULT_ASSUMPTIONS,
});

const EXALTED = ['secondary', 'POWER_WEAPON'];

describe('Archon Vitality (its page, Pavel, ABA-552)', () => {
  it('gives an exalted weapon’s hit a Heat proc for each it has, and the rest none', () => {
    const heat = { status: 'ignite', count: 0.4 };
    expect(archonVitality(context(EXALTED), [heat])).toEqual([{ among: ['ignite'], count: 0.4 }]);
    expect(archonVitality(context(['secondary']), [heat])).toEqual([]);
    expect(archonVitality(context(EXALTED), [{ status: 'knockback', count: 1 }])).toEqual([]);
  });

  it('applies an exalted weapon’s Heat proc twice, and another weapon’s once', () => {
    const VITALITY = mod('archon-vitality', [], { hooks: ['mod.archon-vitality'] });
    const heatOf = (isOn: boolean, compatTags: readonly string[]) => {
      const attacks = [attackOf('normal', { damage: { heat: 100 }, statusChance: 1 })];
      const modules = isOn ? [VITALITY] : [];
      const [hit] = measureBuild({ attacks, modules, weaponChange: { compatTags } }).trace;
      return hit?.procs.find(({ status }) => status === 'ignite')?.count ?? 0;
    };
    expect(heatOf(true, ['POWER_WEAPON'])).toBe(2);
    expect(heatOf(false, ['POWER_WEAPON'])).toBe(1);
    expect(heatOf(true, [])).toBe(1);
  });
});
