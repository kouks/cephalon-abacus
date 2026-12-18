import { describe, expect, it } from 'vitest';

import { enemy } from '@abacus/data/testing/fixtures';

import { GALVANIZED_CHAMBER } from '@/testing/build';
import { attackOf, fightOf, simulateBuild } from '@/testing/metrics';

import { expectedTotals } from './simulation';

/** The test rifle with no procs, 8 shots a second. */
const RIFLE = attackOf('normal', { statusChance: 0 });

const GRUNT = { ...enemy, id: 'grunt', name: 'Grunt', baseHealth: 400 };
const BRUTE = { ...enemy, id: 'brute', name: 'Brute', baseHealth: 1000, role: 'heavy' };
const CHIEF = { ...enemy, id: 'chief', name: 'Chief', baseHealth: 200, role: 'eximus' };

const AT_LEVEL_1 = { level: 1, steelPath: false, modifiers: [] };
const VALUE = { rule: 'value' };

type Fight = { readonly scenario?: object; readonly modules?: readonly { readonly id: string }[] };

const setupOf = ({ scenario = {}, modules = [] }: Fight) => ({
  attacks: [RIFLE],
  modules,
  enemies: [GRUNT, BRUTE, CHIEF],
  scenario: { enemy: { id: 'grunt', ...AT_LEVEL_1 }, duration: 10, runs: 1, ...scenario },
});

const fight = (of: Fight) => simulateBuild(setupOf(of));

/** A group of these enemies, a metre apart, 10 m away. */
const groupOf = (ids: readonly string[], change: object = {}) => ({
  placed: ids.map((id, index) => ({ id, x: index, y: 10 })),
  targeting: VALUE,
  ...change,
});

const alone = (id: string, scenario: object = {}, modules: Fight['modules'] = []) =>
  fight({ scenario: { ...scenario, enemy: { id, ...AT_LEVEL_1 } }, modules }).timeToKill ?? 0;

const killsOf = ({ timeline }: ReturnType<typeof fight>) =>
  timeline.events.flatMap((event) => (event.kind === 'kill' ? [event.t] : []));

describe.each(['expected', 'montecarlo'])('a fight against a group, in %s (BIBLE §18)', (mode) => {
  it('clears it in the sum of each enemy’s fight, and a retarget for each move', () => {
    const each = alone('grunt', { mode }) + alone('brute', { mode });
    const { timeToKill } = fight({ scenario: { mode, group: groupOf(['grunt', 'brute']) } });
    expect(timeToKill).toBeCloseTo(each + 0.5);
    const three = groupOf(['grunt', 'brute', 'chief'], { retarget: 0.8 });
    const all = each + alone('chief', { mode });
    expect(fight({ scenario: { mode, group: three } }).timeToKill).toBeCloseTo(all + 2 * 0.8);
  });

  it('lasts the scenario’s duration when not all die', () => {
    const { timeToKill, lasted } = fight({
      scenario: { mode, duration: 1.5, group: groupOf(['grunt', 'brute']) },
    });
    expect(timeToKill).toBeUndefined();
    expect(lasted).toBe(1.5);
  });
});

describe('targeting (BIBLE §18)', () => {
  it('takes the Eximus first, then the heavy, then the rest', () => {
    const group = groupOf(['grunt', 'brute', 'chief']);
    const fought = fight({ scenario: { group } });
    const [chief = 0, brute = 0] = killsOf(fought);
    expect(chief).toBeCloseTo(alone('chief'));
    expect(brute).toBeCloseTo(chief + 0.5 + alone('brute'));
    expect(fought.timeToKill).toBeCloseTo(brute + 0.5 + alone('grunt'));
  });

  it('takes the enemy with the most others near it, by density', () => {
    const placed = [
      { id: 'grunt', x: 0, y: 5 },
      { id: 'brute', x: 0, y: 20 },
      { id: 'chief', x: 1, y: 20 },
    ];
    const group = { placed, targeting: { rule: 'density', radius: 2 } };
    expect(killsOf(fight({ scenario: { group } }))[0]).toBeCloseTo(alone('brute'));
  });
});

describe('kills in a group fight (BIBLE §18)', () => {
  const both = groupOf(['grunt', 'brute']);

  it('meet the on-kill triggers, whose stacks carry to the next enemy', () => {
    const modules = [GALVANIZED_CHAMBER];
    const each = alone('grunt', {}, modules) + alone('brute', {}, modules);
    expect(fight({ scenario: { group: both }, modules }).timeToKill).toBeLessThan(each + 0.5);
  });

  it('leave the scenario’s kills elsewhere out', () => {
    const galvanized = [GALVANIZED_CHAMBER];
    const at = (killRate: number) =>
      fight({ scenario: { group: both, killRate }, modules: galvanized }).timeToKill;
    expect(at(5)).toBe(at(0));
  });
});

describe('the expected fight’s totals of a group (ABA-517, BIBLE §18)', () => {
  it('are the simulation’s, whatever the mode', () => {
    const group = groupOf(['grunt', 'brute']);
    const { scenario, library } = fightOf(setupOf({ scenario: { group, mode: 'montecarlo' } }));
    const { timeToKill, lasted, direct, dot } = fight({ scenario: { group } });
    expect(expectedTotals(scenario, library)).toEqual({ timeToKill, lasted, direct, dot });
  });
});
