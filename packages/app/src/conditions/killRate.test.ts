import { expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { scenarioOf } from '@/testing/scenario';
import { switchesOf } from '@/testing/switches';

import { killRateOf } from './killRate';

const scenario = scenarioOf({ weaponId: 'felarx' });
const onKill = switchesOf({ weaponId: 'felarx', moduleIds: ['galvanized-savvy'] });
const onHeadshot = switchesOf({ weaponId: 'felarx', moduleIds: ['laser-sight'] });

it('is there where a conditional earns stacks on a kill, and says why', () => {
  expect(onKill.some(({ trigger }) => trigger === 'onKill')).toBe(true);
  const { killRate } = killRateOf({ switches: onKill, scenario, onChange: vi.fn() });
  expect(killRate?.label).toBe('Kills elsewhere');
  expect(killRate?.description).toMatch(/run out, as in the game; these kills earn them again/);
});

it('isn’t there where none does, but for a rate already set, so it can be cleared', () => {
  expect(killRateOf({ switches: onHeadshot, scenario, onChange: vi.fn() })).toEqual({});
  expect(killRateOf({ switches: [], scenario, onChange: vi.fn() })).toEqual({});
  const set = { ...scenario, killRate: 0.5 };
  expect(killRateOf({ switches: [], scenario: set, onChange: vi.fn() }).killRate?.value).toBe(0.5);
});

it('writes the scenario’s kill rate, and none for 0', () => {
  const onChange = vi.fn<(next: Scenario) => void>();
  const { killRate } = killRateOf({ switches: onKill, scenario, onChange });
  killRate?.onChange(2);
  expect(onChange.mock.lastCall?.[0].killRate).toBe(2);
  killRate?.onChange(0);
  expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('killRate');
});
