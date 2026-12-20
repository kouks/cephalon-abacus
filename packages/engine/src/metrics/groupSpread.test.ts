import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { AT_LEVEL_1, groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

type Fight = {
  readonly attack: object;
  readonly xs: readonly number[];
  readonly mode: string;
  readonly modules: readonly { readonly id: string }[];
  /** The statuses the scenario puts on every enemy. */
  readonly statuses?: object;
};

/** One shot at the first of some brutes 10 m away, apart along x. */
const fightOf = ({ attack, xs, mode, modules, statuses = {} }: Fight) => {
  const placed = xs.map((x) => ({ id: 'brute', x, y: 10 }));
  const shot = attackOf('normal', { critChance: 0, fireRate: 0.01, ...attack });
  const group = { placed, targeting: { rule: 'value' } };
  const scenario = { duration: 5, mode, enemy: { id: 'brute', ...AT_LEVEL_1, statuses }, group };
  return simulateBuild({ ...groupSetupOf({ attacks: [shot], modules, scenario }), modules });
};

const groupOf = (result: ReturnType<typeof fightOf>) => must(result.timeline.group, 'A group');

/** The stacks of a status each enemy had on average while it was up, 0 where it never was. */
const mostOf = (result: ReturnType<typeof fightOf>, status: string) =>
  groupOf(result).enemies.map(
    ({ summary }) =>
      summary.uptime.find((up) => up.kind === 'status' && up.status === status)?.stacks ?? 0,
  );

/** Secondary Cryogenic as the library has it: 3 Cold for each Puncture, on all within 15 m. */
const cryogenicTo = (reach: number) =>
  mod('cryogenic', [], { inflicts: [{ onProc: 'weakened', status: 'freeze', count: 3, reach }] });

const CRYOGENIC = cryogenicTo(15);

/** Melee Influence's switch held on: elemental statuses reach the others within 20 m. */
const INFLUENCE = mod('influence', [
  add('statusSpread', 1, { op: 'ADD' }),
  add('statusSpreadRadius', 20, { op: 'ADD' }),
]);

/** Shivering Contagion at this share of its max rank: that much of the Cold reaches those within 6 m. */
const contagionAt = (share: number) =>
  mod('contagion', [
    add('statusSpread.cold', share, { op: 'ADD' }),
    add('statusSpreadRadius', 6, { op: 'ADD' }),
  ]);

/** Melee Influence as the library has it: on an Electricity status, 20% of the time, for 18 s. */
const ON_ELECTRICITY = {
  trigger: 'onStatus:electricity',
  target: 'self',
  stacks: { max: 1, perTrigger: 1, chance: 0.2, decay: 'all', duration: 18 },
};

const INFLUENCE_ON_ELECTRICITY = mod('influence', [
  add('statusSpread', 1, { op: 'ADD', condition: ON_ELECTRICITY }),
  add('statusSpreadRadius', 20, { op: 'ADD' }),
]);

const IRRADIATE = mod('irradiate', [], { hooks: ['arcane.secondary-irradiate'] });

describe.each(['expected', 'montecarlo'])(
  'the arcanes that reach the enemies around, in %s (BIBLE §18, ABA-574)',
  (mode) => {
    it('Secondary Cryogenic’s Cold reaches the enemies within 15 m of a Puncture, and not beyond', () => {
      const attack = { statusChance: 1, damage: { puncture: 10 } };
      const result = fightOf({ attack, xs: [0, 14, 16], mode, modules: [CRYOGENIC] });
      expect(mostOf(result, 'freeze')).toEqual([3, 3, 0]);
    });

    it('Melee Influence spreads elemental statuses within 20 m, not physical ones', () => {
      const attack = { statusChance: 1, damage: { heat: 10, slash: 10 } };
      const spread = fightOf({ attack, xs: [0, 19, 21], mode, modules: [INFLUENCE] });
      const ignited = mostOf(spread, 'ignite');
      expect(ignited[1]).toBeGreaterThan(0);
      expect(ignited[2]).toBe(0);
      expect(mostOf(spread, 'bleed').slice(1)).toEqual([0, 0]);
      const alone = fightOf({ attack, xs: [0, 19], mode, modules: [] });
      expect(mostOf(alone, 'ignite')[1]).toBe(0);
    });

    it('each reaches as far as its own: Melee Influence’s 20 m and Cryogenic’s 15 m together', () => {
      const attack = { statusChance: 1, fireRate: 2, damage: { heat: 10, puncture: 10 } };
      const modules = [INFLUENCE, CRYOGENIC];
      const result = fightOf({ attack, xs: [0, 14, 17], mode, modules });
      const [, near, far] = mostOf(result, 'freeze');
      expect(near).toBeGreaterThan(0);
      expect(far).toBe(0);
      expect(mostOf(result, 'ignite')[2]).toBeGreaterThan(0);
      const wider = [INFLUENCE, cryogenicTo(25)];
      const past = fightOf({ attack, xs: [0, 22], mode, modules: wider });
      expect(mostOf(past, 'freeze')[1]).toBeGreaterThan(0);
      expect(mostOf(past, 'ignite')[1]).toBe(0);
    });

    it('Shivering Contagion spreads as many Cold stacks within 6 m, and no other status (ABA-641)', () => {
      const attack = { statusChance: 1, damage: { cold: 10 }, multishot: 3 };
      const of = (damage: object) =>
        fightOf({
          attack: { ...attack, damage },
          xs: [0, 5.9, 6.1],
          mode,
          modules: [contagionAt(1)],
        });
      expect(mostOf(of({ cold: 10 }), 'freeze')).toEqual([3, 3, 0]);
      expect(mostOf(of({ heat: 10 }), 'ignite').slice(1)).toEqual([0, 0]);
    });

    it('Melee Influence’s Heat ticks on the enemy it spread to', () => {
      const attack = { statusChance: 1, damage: { heat: 10 } };
      const result = fightOf({ attack, xs: [0, 5], mode, modules: [INFLUENCE] });
      expect(groupOf(result).enemies[1]?.taken.splash).toBeGreaterThan(0);
    });

    it('10 Blast stacks it spreads go off at once and burst, and those after them start anew', () => {
      const attack = { statusChance: 1, damage: { blast: 1 }, multishot: 12 };
      const result = fightOf({ attack, xs: [0, 10, 14], mode, modules: [INFLUENCE] });
      const blasts = result.ticks.filter(({ status }) => status === 'detonate');
      const at = (time: number) => blasts.filter(({ t }) => t === time);
      const together = at(0).map(({ stacks }) => stacks.length);
      // 10 on each enemy on their own, and one burst each from the two within 5 m of each other.
      expect(together.filter((stacks) => stacks === 1)).toHaveLength(30);
      expect(together.filter((stacks) => stacks === 10)).toHaveLength(2);
      expect(at(1.5).map(({ stacks }) => stacks.length)).toEqual([1, 1, 1, 1, 1, 1]);
      expect(blasts).toHaveLength(38);
    });

    it('Melee Influence holds once an Electricity status meets its 20%, and never without one', () => {
      const modules = [INFLUENCE_ON_ELECTRICITY];
      const of = (damage: object) =>
        fightOf({ attack: { statusChance: 1, fireRate: 5, damage }, xs: [0, 5], mode, modules });
      expect(mostOf(of({ electricity: 10 }), 'tesla-chain')[1]).toBeGreaterThan(0);
      expect(mostOf(of({ heat: 10 }), 'ignite')[1]).toBe(0);
    });

    it('Secondary Irradiate deals 180% of a hit on 10 Radiation stacks within 7 m', () => {
      const attack = { statusChance: 1, damage: { radiation: 10 }, multishot: 10 };
      const modules = [IRRADIATE];
      const result = fightOf({ attack, xs: [0, 6, 8], mode, modules });
      const [target, beside, away] = groupOf(result).enemies.map(({ taken }) => taken);
      expect(beside?.splash).toBeCloseTo((target?.asTarget ?? 0) * 1.8, 6);
      expect(away?.splash).toBe(0);
      const nine = fightOf({ attack: { ...attack, multishot: 9 }, xs: [0, 6], mode, modules });
      expect(groupOf(nine).enemies[1]?.taken.splash).toBe(0);
    });

    it('Secondary Irradiate’s stacks can be the scenario’s, which are on every enemy (ABA-586)', () => {
      const attack = { statusChance: 0, damage: { radiation: 10 } };
      const modules = [IRRADIATE];
      const splashWith = (confusion: number) => {
        const fight = { attack, xs: [0, 6], mode, modules, statuses: { confusion } };
        return groupOf(fightOf(fight)).enemies[1]?.taken.splash;
      };
      expect(splashWith(10)).toBeGreaterThan(0);
      expect(splashWith(9)).toBe(0);
    });
  },
);

it('Shivering Contagion spreads a share of the Cold below its max rank (ABA-641)', () => {
  const attack = { statusChance: 1, damage: { cold: 10 }, multishot: 2 };
  const fight = { attack, xs: [0, 5], mode: 'expected', modules: [contagionAt(0.5)] };
  const [target, beside] = mostOf(fightOf(fight), 'freeze');
  expect(target).toBe(2);
  // Two stacks, each there half the time: one on average, over the 75% that either is.
  expect(beside).toBeCloseTo(1 / 0.75, 9);
});
