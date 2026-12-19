import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { fightGroupOf as fight, groupOf } from '@/testing/group';
import { attackOf } from '@/testing/metrics';

/** A rifle that bleeds each hit, a shot a second, its bleed killing both enemies. */
const BLEEDER = attackOf('normal', { damage: { slash: 20 }, statusChance: 1, fireRate: 1 });

const MODES = ['expected', 'montecarlo'];

/** A chief, then a grunt: 200 and 400 health, without armor. */
const PAIR = groupOf(['chief', 'grunt']);

const bled = (scenario: object = {}) =>
  fight({ attacks: [BLEEDER], scenario: { group: PAIR, duration: 30, ...scenario } });

const sumOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

const groupOf_ = (result: ReturnType<typeof fight>) =>
  must(result.timeline.group, 'A group fight has its group');

describe.each(MODES)('a group fight’s headline, in %s (BIBLE §18)', (mode) => {
  it('counts the damage its enemies took, overkill out, over the time to clear', () => {
    const result = fight({ scenario: { mode, group: PAIR } });
    expect(result.direct + result.dot).toBeCloseTo(600, 6);
    expect(result).toMatchObject({ died: 2, dot: 0 });
  });

  it('counts its DoT apart, overkill out too', () => {
    const { direct, dot, timeToKill } = bled({ mode });
    expect(direct + dot).toBeCloseTo(600, 6);
    expect(dot).toBeGreaterThan(0);
    expect(timeToKill).toBeDefined();
  });

  it('adds up to its damage over time, and by tier, type, status and source (ABA-603)', () => {
    // The rifle's last hits are overkill, and the bleeder's last ticks.
    for (const result of [fight({ scenario: { mode, group: PAIR } }), bled({ mode })]) {
      const { direct, dot, series, timeline, summary } = result;
      const { tiers, types, ticks } = timeline.dealt;
      const all = (parts: readonly { readonly values: readonly number[] }[]) =>
        sumOf(parts.flatMap(({ values }) => values));
      for (const each of [sumOf(series.direct), all(tiers), all(types)])
        expect(each).toBeCloseTo(direct, 6);
      for (const each of [sumOf(series.dot), all(ticks)]) expect(each).toBeCloseTo(dot, 6);
      const shared = summary.sources.find(({ kind }) => kind === 'direct')?.share;
      expect(shared).toBeCloseTo(direct / (direct + dot), 6);
    }
  });

  it('has hits as the game shows them, each with how much of it landed (ABA-603)', () => {
    const { trace, direct } = fight({ scenario: { mode, group: PAIR } });
    const full = trace.map(({ perType, share = 1 }) => share * sumOf([...perType.values()]));
    expect(sumOf(full)).toBeGreaterThan(600);
    expect(sumOf(full.map((damage, at) => damage * (trace[at]?.kept ?? 1)))).toBeCloseTo(direct, 6);
    expect(trace[0]).not.toHaveProperty('kept');
  });

  it('says how many died, where not all did, over the whole fight', () => {
    const result = fight({ scenario: { mode, group: groupOf(['chief', 'brute']), duration: 1 } });
    expect(result).toMatchObject({ died: 1, lasted: 1 });
    expect(result.timeToKill).toBeUndefined();
  });
});

describe('a group fight’s spread (BIBLE §18)', () => {
  it('is of the time to clear, of DPS overkill out, and the share of runs that cleared', () => {
    const scenario = { mode: 'montecarlo', runs: 3, group: PAIR };
    const { spread, timeToKill = 0 } = fight({ scenario });
    expect(spread).toMatchObject({ killed: 1, timeToKill: { median: timeToKill } });
    expect(spread?.dps.mean).toBeCloseTo(600 / timeToKill, 6);
    const short = fight({ scenario: { ...scenario, duration: 0.2 } });
    expect(short.spread?.killed).toBe(0);
  });

  it('has how many died in each run, every one where it cleared (ABA-589)', () => {
    const scenario = { mode: 'montecarlo', runs: 3, group: PAIR };
    const diedIn = (duration: number) => fight({ scenario: { ...scenario, duration } }).spread;
    expect(diedIn(10)?.each.map(({ died }) => died)).toEqual([2, 2, 2]);
    expect(diedIn(10)?.died).toEqual({ mean: 2, p10: 2, median: 2, p90: 2 });
    expect(diedIn(0.5)?.each.map(({ died }) => died)).toEqual([1, 1, 1]);
  });
});

describe.each(MODES)('a group fight’s enemies, in %s (BIBLE §18)', (mode) => {
  const { enemies, kinds } = groupOf_(bled({ mode }));
  const chief = must(enemies[0], 'The chief');
  const grunt = must(enemies[1], 'The grunt');

  it('are each of their kind, role and level, where they stood, and what kills them', () => {
    expect(chief).toMatchObject({ id: 'chief', role: 'eximus', level: 1, place: { x: 0, y: 10 } });
    expect(grunt).toMatchObject({ id: 'grunt', role: 'fodder', place: { x: 1, y: 10 } });
    expect([chief.effectiveHealth, grunt.effectiveHealth]).toEqual([200, 400]);
  });

  it('became the target as the one before died, and took the retarget time to be fired at', () => {
    expect(chief).toMatchObject({ targetedAt: 0, timeToKill: chief.diedAt });
    expect(grunt.targetedAt).toBe(chief.diedAt);
    expect(grunt.timeToKill).toBeCloseTo((grunt.diedAt ?? 0) - (chief.diedAt ?? 0) - 0.5);
  });

  it('took their health, all as the target, and died of what dealt the last of it', () => {
    expect(chief.taken).toEqual({ asTarget: 200, splash: 0 });
    expect(grunt.taken).toEqual({ asTarget: 400, splash: 0 });
    expect(grunt.killedBy).toEqual({ kind: 'tick', status: 'bleed' });
    const shot = groupOf_(fight({ scenario: { mode, group: PAIR } })).enemies[0];
    expect(shot?.killedBy).toEqual({ kind: 'hit' });
  });

  it('each have their health over time, and what each step took of it', () => {
    expect(chief.layers.health[0]).toEqual({ t: 0, value: 200 });
    expect(chief.layers.health.at(-1)).toEqual({ t: chief.diedAt, value: 0 });
    expect(sumOf([...grunt.dealt.direct, ...grunt.dealt.dot])).toBeCloseTo(400, 6);
  });

  it('each have their damage sources and their statuses’ uptime', () => {
    const sources = chief.summary.sources.map(({ kind }) => kind);
    expect(sources).toEqual(expect.arrayContaining(['direct', 'ticks']));
    expect(chief.summary.uptime).toEqual([expect.objectContaining({ status: 'bleed' })]);
  });

  it('are counted by kind, with the median time to kill one', () => {
    expect(kinds).toEqual([
      { id: 'chief', count: 1, died: 1, timeToKill: chief.timeToKill },
      { id: 'grunt', count: 1, died: 1, timeToKill: grunt.timeToKill },
    ]);
  });
});

it('ends a cleared group’s health at 0, whatever its DoT’s shares round to (ABA-603)', () => {
  const bleeder = attackOf('normal', { damage: { slash: 20 }, statusChance: 0.3, fireRate: 3 });
  const group = groupOf(['chief', 'grunt', 'brute', 'grunt']);
  const { timeline, died } = fight({ attacks: [bleeder], scenario: { group, duration: 900 } });
  expect(died).toBe(4);
  expect(must(timeline.group, 'Its group').left.at(-1)?.value).toBe(0);
});

describe('a group over time (BIBLE §18)', () => {
  const result = fight({ scenario: { group: groupOf(['chief', 'grunt', 'grunt']) } });
  const { left, alive, target, enemies } = groupOf_(result);
  const deaths = enemies.map(({ diedAt }) => diedAt);

  it('has its health left, every enemy’s added up, and how many are alive', () => {
    expect(left[0]).toEqual({ t: 0, value: 1000 });
    expect(left.at(-1)).toEqual({ t: result.timeToKill, value: 0 });
    expect(alive).toEqual([
      { t: 0, value: 3 },
      { t: deaths[0], value: 2 },
      { t: deaths[1], value: 1 },
      { t: deaths[2], value: 0 },
    ]);
  });

  it('has its target, and an event for each new one and each kill, naming the enemy', () => {
    expect(target).toEqual([
      { t: 0, value: 0 },
      { t: deaths[0], value: 1 },
      { t: deaths[1], value: 2 },
    ]);
    const named = result.timeline.events.filter(({ kind }) => kind === 'kill' || kind === 'target');
    expect(named).toEqual([
      { kind: 'target', t: 0, enemy: 0 },
      { kind: 'kill', t: deaths[0], enemy: 0 },
      { kind: 'target', t: deaths[0], enemy: 1 },
      { kind: 'kill', t: deaths[1], enemy: 1 },
      { kind: 'target', t: deaths[1], enemy: 2 },
      { kind: 'kill', t: deaths[2], enemy: 2 },
    ]);
  });
});

describe('a fight against one enemy (BIBLE §18)', () => {
  it('keeps its shape: no group, no count of the dead, and no targets', () => {
    const result = fight({});
    expect(result.timeline.group).toBeUndefined();
    expect(result).not.toHaveProperty('died');
    const { spread } = fight({ scenario: { mode: 'montecarlo' } });
    expect(spread).not.toHaveProperty('died');
    expect(spread?.each[0]).not.toHaveProperty('died');
    expect(result.timeline.events.some(({ kind }) => kind === 'target')).toBe(false);
  });
});
