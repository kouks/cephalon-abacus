import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly evolution?: string;
  readonly modules?: readonly string[];
  readonly build?: object;
  readonly change?: object;
};

/** A minute of fire at the neutral dummy's head. */
const fightOf = ({ weaponId, evolution, modules = [], build = {}, change = {} }: Setup) =>
  simulate(
    scenarioSchema.parse({
      ...scenario,
      build: {
        weaponId,
        modules: modules.map((moduleId) => ({ moduleId })),
        elementOrder: [],
        conditionals: { all: 'off', overrides: [] },
        ...(evolution === undefined ? {} : { evolutions: [evolution] }),
        ...build,
      },
      enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
      aim: { head: 1, body: 0 },
      mode: 'montecarlo',
      runs: 20,
      seed: 3,
      duration: 60,
      ...change,
    }),
    library,
  );

type Fought = ReturnType<typeof fightOf>;

const reloading = ({ timeline }: Fought) =>
  timeline.events.flatMap((event) => (event.kind === 'reload' ? [event.until - event.t] : []));
const refills = ({ timeline }: Fought) =>
  timeline.events.flatMap((event) => (event.kind === 'refill' ? [event] : []));
const sumOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
const dpsOf = ({ direct, dot, lasted }: Fought) => (direct + dot) / lasted;

const expected = { mode: 'expected' };
const killing = { killRate: 0.5 };
const LATO = { weaponId: 'lato', evolution: 'lato-exact-penance' };

describe('Incarnon evolutions that refill the magazine (ABA-559)', () => {
  it('are all in the library, each on its trigger and at its chance', () => {
    const choices = [...library.weapons.values()]
      .flatMap(({ incarnon }) => incarnon?.evolutions ?? [])
      .flatMap((tier) => tier.choices);
    const all = choices.flatMap(({ id, refills: [own] = [] }) => (own ? [[id, own]] : []));
    expect(Object.fromEntries(all)).toEqual({
      'furis-executioners-fortune': { trigger: 'onHeadshot', chance: 0.1 },
      'lato-exact-penance': { trigger: 'onKill', chance: 0.5 },
      'phenmor-executioners-fortune': { trigger: 'onWeakPointKill', chance: 0.2 },
      'strun-galvanic-reload': { trigger: 'onElectrifiedHit', chance: 0.4, rounds: 1 },
    });
  });

  it('Exact Penance: a kill fills the Lato’s magazine half the time, so it reloads less', () => {
    const plain = fightOf({ weaponId: 'lato', change: killing });
    const penance = fightOf({ ...LATO, change: killing });
    expect(reloading(penance).length).toBeLessThan(reloading(plain).length);
    const [first, ...rest] = refills(penance);
    expect(first).toMatchObject({ times: 1, source: { name: 'Exact Penance' } });
    expect([first, ...rest].every((each) => (each?.t ?? 1) % 2 === 0)).toBe(true);
    expect(refills(fightOf(LATO))).toEqual([]);
  });

  it('Exact Penance: doesn’t reach the Incarnon form, as its page says', () => {
    const form = fightOf({ ...LATO, build: { incarnonForm: true }, change: killing });
    const swaps = form.timeline.events.flatMap((event) => (event.kind === 'swap' ? [event] : []));
    const isInForm = (t: number) => swaps.findLast((swap) => swap.t <= t)?.toForm === true;
    expect(swaps.length).toBeGreaterThan(1);
    expect(refills(form).filter(({ t }) => isInForm(t))).toEqual([]);
  });

  it('Executioner’s Fortune: reloads take less time in expected value, as the runs average', () => {
    const furis = { weaponId: 'furis', evolution: 'furis-executioners-fortune' };
    const average = fightOf(furis).spread?.dps.mean ?? 0;
    const mean = fightOf({ ...furis, change: expected });
    const plain = fightOf({ weaponId: 'furis', change: expected });
    expect(sumOf(reloading(mean))).toBeLessThan(sumOf(reloading(plain)) / 4);
    expect(dpsOf(mean) / average).toBeGreaterThan(0.95);
    expect(dpsOf(mean) / average).toBeLessThan(1.05);
  });

  it('Galvanic Reload: puts a round back for a hit on an enemy with Electricity on it', () => {
    const strun = { weaponId: 'strun', evolution: 'strun-galvanic-reload' };
    const shocked = { ...strun, modules: ['charged-shell'] };
    expect(refills(fightOf(strun))).toEqual([]);
    expect(refills(fightOf(shocked))[0]).toMatchObject({ times: 1, rounds: 1 });
    const mean = fightOf({ ...shocked, change: expected });
    const average = fightOf(shocked).spread?.dps.mean ?? 0;
    expect(dpsOf(mean) / average).toBeGreaterThan(0.94);
    expect(dpsOf(mean) / average).toBeLessThan(1.06);
  });
});
