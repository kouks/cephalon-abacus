import { describe, expect, it, vi } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { holsterRowOf } from './holster';

const statsOf = (moduleIds: readonly string[], holsterReload = false) => {
  const scenario = scenarioOf({
    weaponId: 'braton',
    modules: moduleIds.map((moduleId) => ({ moduleId })),
    ...(holsterReload ? { holsterReload } : {}),
  });
  const attack = evaluateNow(scenario, library).byAttack[0];
  if (attack === undefined) throw new Error('Braton has no attack');
  return attack.stats;
};

describe('the holster row (BIBLE §9)', () => {
  it('is absent where nothing reloads the weapon while holstered', () => {
    expect(holsterRowOf({ stats: statsOf([]), weaponName: 'Braton', onChange: vi.fn() })).toBe(
      undefined,
    );
  });

  it('names the mod, and the holster against the reload it replaces', () => {
    const row = holsterRowOf({
      stats: statsOf(['tactical-reload']),
      weaponName: 'Braton',
      onChange: vi.fn(),
    });
    expect(row).toMatchObject({
      name: 'Tactical Reload',
      trigger: 'use holster to reload',
      stacks: 0,
      maxStacks: 1,
      note: 'Holstered 5 s to fill the magazine, in place of the 2 s reload',
    });
  });

  it('is on while the build reloads by holstering, and still names the reload', () => {
    const handleChange = vi.fn<(isUsed: boolean) => void>();
    const row = holsterRowOf({
      stats: statsOf(['tactical-reload'], true),
      weaponName: 'Braton',
      onChange: handleChange,
    });
    expect(row?.stacks).toBe(1);
    expect(row?.note).toBe('Holstered 5 s to fill the magazine, in place of the 2 s reload');
    row?.onChange(0);
    expect(handleChange).toHaveBeenLastCalledWith(false);
  });
});
