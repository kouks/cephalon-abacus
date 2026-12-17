import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';
import { MOST_TRACES } from '@/timeline/series';
import type { HitTrace } from '@/trace/hitTrace';

/** The test rifle, crits that double it half the time, and procs that bleed half the time. */
const RIFLE = attackOf('normal', {
  damage: { impact: 50, slash: 50 },
  critChance: 0.5,
  critMultiplier: 2,
  statusChance: 0.5,
  flags: ['canHeadshot', 'canCrit'],
});

const fight = (scenario: object, modules: readonly { readonly id: string }[] = []) =>
  simulateBuild({ attacks: [RIFLE], modules, scenario: { duration: 2, ...scenario } });

const TARGET = { ...enemy, id: 'target', baseHealth: 1000 };
const AT_TARGET = { id: 'target', level: 1, steelPath: false, modifiers: [] };

describe('one run of a fight, in full (BIBLE §9, ABA-184)', () => {
  it('is the run of that index in the set, alone', () => {
    const set = fight({ mode: 'montecarlo', seed: 5, runs: 4 });
    const run = must(set.spread?.each[2], 'Four runs');
    const named = fight({ mode: 'montecarlo', seed: 5, runs: 4, run: 2 });
    expect(named.direct + named.dot).toBe(run.damage);
    expect(named.lasted).toBe(run.lasted);
    expect(named.spread).toBeUndefined();
  });

  it('traces every hit and tick of the run, where the set keeps 200', () => {
    const long = { mode: 'montecarlo', seed: 5, runs: 1, duration: 40 };
    expect(fight(long).trace).toHaveLength(MOST_TRACES);
    const { trace, ticks } = fight({ ...long, run: 0 });
    expect(trace.length).toBeGreaterThan(MOST_TRACES);
    expect(ticks.length).toBeGreaterThan(MOST_TRACES);
  });

  it('names the crit tier each drawn hit is of, and none in expected value (ABA-266)', () => {
    const { trace, timeline } = fight({ mode: 'montecarlo', seed: 5, runs: 1, run: 0 });
    const total = (values: Iterable<number>) => [...values].reduce((sum, value) => sum + value, 0);
    const damageOf = (tier: number) =>
      total(
        trace
          .filter(({ critTier }) => critTier === tier)
          .map(({ perType }) => total(perType.values())),
      );
    expect(timeline.dealt.tiers.map(({ tier }) => tier)).toEqual([0, 1]);
    for (const { tier, values } of timeline.dealt.tiers) {
      expect(damageOf(tier)).toBeCloseTo(total(values), 6);
    }
    expect(fight({}).trace.every(({ critTier }) => critTier === undefined)).toBe(true);
  });

  it('traces how much of a hit each is, so a run’s traces add up to what it dealt (ABA-193)', () => {
    const split = (scenario: object) =>
      simulateBuild({
        attacks: [{ ...RIFLE, multishot: 1.5 }],
        scenario: { duration: 2, ...scenario },
      });
    const total = (values: Iterable<number>) => [...values].reduce((sum, value) => sum + value, 0);
    const dealt = (trace: readonly HitTrace[]) =>
      total(trace.map(({ perType, share = 1 }) => share * total(perType.values())));
    const expected = split({});
    const drawn = split({ mode: 'montecarlo', seed: 5, runs: 1, run: 0 });
    expect(expected.trace.some(({ share }) => share === 0.5)).toBe(true);
    expect(dealt(expected.trace)).toBeCloseTo(expected.direct, 6);
    expect(dealt(drawn.trace)).toBeCloseTo(drawn.direct, 6);
  });

  it('says there is no such run', () => {
    expect(() => fight({ mode: 'montecarlo', runs: 4, run: 4 })).toThrow('No run 4 of 4');
  });
});

describe('what changed over a fight (BIBLE §9, ABA-184)', () => {
  it('steps health down from full as hits land, to the death', () => {
    const killed = simulateBuild({
      attacks: [RIFLE],
      enemies: [TARGET],
      scenario: { duration: 30, enemy: AT_TARGET },
    });
    const { health } = killed.timeline.layers;
    const values = health.map(({ value }) => value);
    expect(health[0]).toEqual({ t: 0, value: 1000 });
    expect(values).toEqual([...values].sort((one, other) => other - one));
    expect(values.at(-1)).toBeLessThanOrEqual(0);
    expect(killed.timeline.events.at(-1)).toEqual({ kind: 'death', t: killed.timeToKill });
  });

  it('has each reload from the magazine’s last shot until it ends', () => {
    const { timeline } = fight({ duration: 10 });
    const reloads = timeline.events.filter(({ kind }) => kind === 'reload');
    expect(reloads).toHaveLength(1);
    const reload = must(reloads[0], 'One reload');
    expect(reload.kind === 'reload' && reload.until - reload.t).toBeCloseTo(2, 9);
  });

  it('has a status the scenario puts on the enemy at its stacks all fight', () => {
    const { timeline } = fight({
      enemy: { ...AT_TARGET, id: 'neutral-dummy', statuses: { virus: 3 } },
    });
    expect(timeline.statuses).toContainEqual({ status: 'virus', steps: [{ t: 0, value: 3 }] });
  });

  it('steps a status up as procs add stacks, and down as they run out, between hits too', () => {
    const { timeline } = fight({ duration: 10 });
    const bleed = must(
      timeline.statuses.find(({ status }) => status === 'bleed'),
      'It bleeds',
    );
    const reload = must(
      timeline.events.find(({ kind }) => kind === 'reload'),
      'It reloads',
    );
    const values = bleed.steps.map(({ value }) => value);
    expect(values[0]).toBeGreaterThan(0);
    expect(Math.max(...values)).toBeGreaterThan(values[0] ?? 0);
    const down = bleed.steps.filter(({ t, value }, index) => {
      const during = reload.kind === 'reload' && t > reload.t && t < reload.until;
      return during && value < (values[index - 1] ?? 0);
    });
    expect(down.length).toBeGreaterThan(0);
    expect(bleed.steps.every(({ t }, index) => t > (bleed.steps[index - 1]?.t ?? -1))).toBe(true);
  });

  it('steps a switch up from the trigger that earns its stacks, at most its most', () => {
    const condition = {
      trigger: 'onKill',
      target: 'self',
      stacks: { max: 2, perTrigger: 1, decay: 'all', duration: 20 },
    };
    const buff = mod('buff', [add('damage.base', 1, { condition })]);
    const { timeline } = fight({ duration: 5, killRate: 1 }, [buff]);
    expect(timeline.switches).toHaveLength(1);
    expect(timeline.switches[0]).toMatchObject({ source: { id: 'buff' }, most: 2 });
    expect(timeline.switches[0]?.trigger).toBe('onKill');
    expect(timeline.switches[0]?.steps.at(-1)?.value).toBe(2);
    const kills = timeline.events.filter(({ kind }) => kind === 'kill');
    expect(kills.map(({ t }) => t)).toEqual([1, 2, 3, 4]);
  });
});

describe('when switches earn and status stacks live (BIBLE §9, §13, ABA-264)', () => {
  it('has a switch earn at each kill, renewed at its most once it is there', () => {
    const condition = {
      trigger: 'onKill',
      target: 'self',
      stacks: { max: 2, perTrigger: 1, decay: 'all', duration: 20 },
    };
    const buff = mod('buff', [add('damage.base', 1, { condition })]);
    const { timeline } = fight({ duration: 5, killRate: 1 }, [buff]);
    const after = timeline.earned;
    expect(after.map(({ t, stacks }) => [t, stacks])).toEqual([
      [1, 1],
      [2, 2],
      [3, 2],
      [4, 2],
    ]);
    expect(after.map(({ key, until }) => [key, until])).toEqual(
      [21, 22, 23, 24].map((until) => [timeline.switches[0]?.key, until]),
    );
  });

  it('has the stacks live at a time add up to the status’s step, each from a traced hit', () => {
    const run = fight({ mode: 'montecarlo', seed: 3, runs: 1, run: 0, duration: 10 });
    const lives = run.timeline.stacks.filter(({ status }) => status === 'bleed');
    const bleed = must(
      run.timeline.statuses.find(({ status }) => status === 'bleed'),
      'It bleeds',
    );
    expect(lives.length).toBeGreaterThan(3);
    for (const { t, value } of bleed.steps) {
      const live = lives.filter((life) => life.t <= t && life.until > t);
      expect(live.reduce((sum, { amount }) => sum + amount, 0)).toBe(value);
    }
    for (const life of lives) {
      const hit = run.trace.find(({ t, pellet }) => t === life.t && pellet === life.pellet);
      expect(hit?.procs.map(({ status }) => status)).toContain('bleed');
    }
  });

  it('ends a stack where the fight does, if it is still on', () => {
    const { timeline, lasted } = fight({ duration: 2 });
    expect(Math.max(...timeline.stacks.map(({ until }) => until))).toBeLessThanOrEqual(lasted);
  });
});

describe('what each step of a fight dealt (BIBLE §9, ABA-184)', () => {
  const sumOf = (parts: readonly { readonly values: readonly number[] }[], index: number) =>
    parts.reduce((sum, { values }) => sum + (values[index] ?? 0), 0);

  it.each(['expected', 'montecarlo'])('splits each step as the series has it, in %s', (mode) => {
    const { series, timeline } = simulateBuild({
      attacks: [{ ...RIFLE, multishot: 1.5 }],
      scenario: { mode, runs: 1, duration: 10 },
    });
    const { dealt } = timeline;
    expect(dealt.step).toBe(series.step);
    expect(dealt.tiers.map(({ tier }) => tier)).toEqual([0, 1]);
    expect(dealt.types.map(({ type }) => type).sort()).toEqual(['impact', 'slash']);
    expect(dealt.ticks.map(({ status }) => status)).toEqual(['bleed']);
    series.direct.forEach((direct, index) => {
      expect(sumOf(dealt.tiers, index)).toBeCloseTo(direct, 6);
      expect(sumOf(dealt.types, index)).toBeCloseTo(direct, 6);
      expect(sumOf(dealt.ticks, index)).toBeCloseTo(series.dot[index] ?? 0, 6);
    });
  });

  it('has crits deal twice what white hits do, half the time (a 2x crit is 2.0005x)', () => {
    const { timeline } = fight({ duration: 10 });
    const [white, yellow] = timeline.dealt.tiers.map(({ values }) => sumOf([{ values }], 0));
    expect((yellow ?? 0) / (white ?? 1)).toBeCloseTo(2, 2);
  });
});

describe('a gun’s magazine over the fight (ABA-549)', () => {
  const roundsOf = (attack: object, modules: readonly { readonly id: string }[] = []) =>
    simulateBuild({ attacks: [{ ...RIFLE, ...attack }], modules, scenario: { duration: 8 } })
      .timeline.magazine;

  it('falls a round a shot, is empty through its reload, then full again', () => {
    const steps = must(roundsOf({}), 'A magazine of 45');
    expect(steps.slice(0, 4).map(({ value }) => value)).toEqual([45, 44, 43, 42]);
    const empty = steps.findIndex(({ value }) => value === 0);
    expect(steps[empty]?.t).toBeCloseTo(44 / 8, 9);
    // The reload starts after the last shot's delay and takes 2 s.
    expect(steps[empty + 1]?.t).toBeCloseTo(45 / 8 + 2, 9);
    expect(steps[empty + 1]?.value).toBe(45);
  });

  it('falls by each shot’s rounds, and less with ammo efficiency', () => {
    const two = must(roundsOf({ ammoCost: 2 }), 'Two rounds a shot');
    expect(two.slice(0, 3).map(({ value }) => value)).toEqual([45, 43, 41]);
    const efficient = mod('efficient', [add('ammoEfficiency', 0.5, { op: 'ADD' })]);
    const half = must(roundsOf({}, [efficient]), 'Half a round a shot');
    expect(half.slice(0, 3).map(({ value }) => value)).toEqual([45, 44.5, 44]);
  });

  it('is absent where shots cost nothing', () => {
    expect(roundsOf({ ammoCost: 0 })).toBeUndefined();
  });
});
