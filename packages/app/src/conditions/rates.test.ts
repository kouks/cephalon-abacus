import { expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { GROUP } from '@/testing/group';
import { scenarioOf } from '@/testing/scenario';
import { switchesOf } from '@/testing/switches';

import { castRateOf, hasMeleeKills, killRateOf } from './rates';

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

it('is off for a battle group, whose own kills count (ABA-593)', () => {
  const group = { ...scenario, group: GROUP };
  const { killRate } = killRateOf({ switches: onKill, scenario: group, onChange: vi.fn() });
  expect(killRate).toMatchObject({ disabledReason: 'A group’s own kills count' });
  expect(killRateOf({ switches: [], scenario: group, onChange: vi.fn() })).toEqual({});
});

it('is there for a melee weapon’s on-melee-kill conditional, but not for a gun’s (ABA-608)', () => {
  const fury = switchesOf({ weaponId: 'okina-prime', moduleIds: ['berserker-fury'] });
  const onChange = vi.fn();
  const melee = killRateOf({ switches: fury, scenario, isMelee: true, onChange });
  expect(melee.killRate?.label).toBe('Kills elsewhere');
  expect(killRateOf({ switches: fury, scenario, isMelee: false, onChange })).toEqual({});
});

it('has melee kills in a melee weapon’s fight with a group or kills elsewhere alone (ABA-608)', () => {
  const group = { ...scenario, group: GROUP };
  const elsewhere = { ...scenario, killRate: 0.5 };
  expect([group, elsewhere, scenario].map((each) => hasMeleeKills(each, true))).toEqual([
    true,
    true,
    false,
  ]);
  expect(hasMeleeKills(group, false)).toBe(false);
});

const onCast = switchesOf({ weaponId: 'felarx', moduleIds: ['fractalized-reset'] });

it('has Casts where a conditional earns stacks on a cast, and writes the scenario’s cast rate', () => {
  expect(onCast.some(({ trigger }) => trigger === 'onAbilityCast')).toBe(true);
  const onChange = vi.fn<(next: Scenario) => void>();
  const { castRate } = castRateOf({ switches: onCast, scenario, onChange });
  expect(castRate?.label).toBe('Casts');
  expect(castRate?.description).toMatch(/these casts earn them again/);
  castRate?.onChange(0.2);
  expect(onChange.mock.lastCall?.[0].castRate).toBe(0.2);
  castRate?.onChange(0);
  expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('castRate');
});

it('has no Casts where nothing counts casts, but for a rate already set', () => {
  expect(castRateOf({ switches: onKill, scenario, onChange: vi.fn() })).toEqual({});
  const set = { ...scenario, castRate: 0.2 };
  expect(castRateOf({ switches: [], scenario: set, onChange: vi.fn() }).castRate?.value).toBe(0.2);
});
