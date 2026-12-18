import { describe, expect, it } from 'vitest';

import { GALVANIZED_CHAMBER } from '@/testing/build';
import {
  AT_LEVEL_1,
  fightGroupOf as fight,
  type GroupFight as Fight,
  groupOf,
  groupSetupOf,
} from '@/testing/group';
import { fightOf } from '@/testing/metrics';

import { expectedTotals } from './simulation';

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
    const { scenario, library } = fightOf(
      groupSetupOf({ scenario: { group, mode: 'montecarlo' } }),
    );
    const { timeToKill, lasted, direct, dot } = fight({ scenario: { group } });
    expect(expectedTotals(scenario, library)).toEqual({ timeToKill, lasted, direct, dot });
  });
});
