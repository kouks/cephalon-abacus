import { describe, expect, it } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { groupFight } from '@/testing/groupFight';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { simulateNow } from './evaluateNow';
import { dpsOf, gainScenarios, gainsFrom } from './gains';
import { gainsOf } from './handleRequest';

const totals = { direct: 900, dot: 100, lasted: 4 };

const idsIn = ({ build }: Scenario) => build.modules.map(({ moduleId }) => moduleId);

describe('gains', () => {
  it('takes the DPS from the fight’s damage over its length, and none from a fight over at 0 s', () => {
    expect(dpsOf(totals)).toBe(250);
    expect(dpsOf({ ...totals, lasted: 0 })).toBeUndefined();
  });

  it('fights the build, then the build without each module in turn', () => {
    const scenario = scenarioOf({ weaponId: 'braton' });
    const build = { ...scenario.build, modules: [{ moduleId: 'a' }, { moduleId: 'b' }] };
    const fights = gainScenarios({ ...scenario, build });
    expect(fights.map(idsIn)).toEqual([['a', 'b'], ['b'], ['a']]);
  });

  it('gives the DPS and each without, or the first problem alone', () => {
    const fought = (lasted: number) =>
      ({ status: 'fought', totals: { ...totals, lasted } }) as const;
    expect(gainsFrom([fought(4), fought(0), fought(10)])).toEqual({
      status: 'gained',
      dps: 250,
      without: [undefined, 100],
    });
    const failed = { status: 'failed', message: 'no' } as const;
    expect(gainsFrom([fought(4), failed])).toBe(failed);
  });

  it('fights the battle group, where the target is one (ABA-577)', () => {
    const [mod] = groupFight.build.modules;
    const scenario = { ...groupFight, build: { ...groupFight.build, modules: mod ? [mod] : [] } };
    const gained = gainsOf(scenario, library);
    const fought = simulateNow({ ...scenario, mode: 'expected' }, library);
    expect(fought.timeline.group?.enemies).toHaveLength(18);
    expect(gained).toMatchObject({ status: 'gained' });
    expect(gained.status === 'gained' ? gained.dps : 0).toBeCloseTo(dpsOf(fought) ?? 0, 6);
    expect(gained.status === 'gained' ? gained.without[0] : 0).toBeLessThan(dpsOf(fought) ?? 0);
  });
});
