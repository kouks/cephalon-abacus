import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, makeLibrary, mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

import { swingTimes } from './comboOf';

/** A heavy blade whose combo lasts 5 s, in the test stance's class. */
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

/** One swing a second: 30 Impact, 30 Puncture and 40 Slash, 103.125 quantized, that never crits or procs. */
const SWING = attackOf('normal', { fireRate: 1, ammoCost: 0, statusChance: 0 });

/** Toxic Lash at its most: 30% of each hit as Toxin, sure to proc. */
const LASH = mod('lash', [], {
  compat: { slots: ['primary'] },
  spawns: [
    {
      id: 'lash',
      pct: 0.3,
      damageType: 'toxin',
      procRule: 'always',
      critRule: 'never',
      factionRule: 'again',
    },
  ],
});

type Setup = {
  readonly stance?: { readonly id: string; readonly combo: string };
  readonly modules?: readonly { readonly id: string }[];
};

const measureOf = ({ stance, modules = [] }: Setup = {}) =>
  measureBuild({
    attacks: [SWING],
    weaponChange: { melee: MELEE },
    modules,
    build: stance === undefined ? {} : { stance },
  });

const NEUTRAL = { id: 'test-stance', combo: 'neutral' };

const stanceValues = ({ factors }: HitTrace) =>
  factors.filter(({ name }) => name.startsWith('stance')).map(({ value }) => value);
const statusesOf = ({ procs }: HitTrace) => procs.map(({ status }) => status);

const plain = measureOf();
const neutral = measureOf({ stance: NEUTRAL });
const combo = must(neutral.stance, 'The combo');
/** The third hit's Slash × 1.25 makes 40% Slash 16/32, not 13/32: 36/32 where the swing is 33/32. */
const SLASHED = 36 / 33;

describe('a stance’s combo (BIBLE §12)', () => {
  it('shows each hit in the trace, at its multiplier and the time its swing starts', () => {
    const rows = neutral.trace.map((trace) => [trace.t, stanceValues(trace)]);
    expect(rows).toEqual([
      [0, [3]],
      [1, [2]],
      [1, [1]],
    ]);
  });

  it('deals each hit’s multiplier of the firing mode’s, as many times as it lands', () => {
    const [first, second] = combo.swings;
    expect(first?.damage).toBeCloseTo(3 * plain.perShot, 9);
    expect(second?.hits.map(({ damage }) => damage)).toEqual([
      expect.closeTo(2 * 2 * plain.perShot, 9),
      expect.closeTo(SLASHED * plain.perShot, 9),
    ]);
    expect(combo.perCombo).toBeCloseTo((7 + SLASHED) * plain.perShot, 9);
  });

  it('multiplies a type by its physical multiplier before quantization (T-15, ABA-119)', () => {
    const share = neutral.trace[2]?.factors.find(
      ({ name, type }) => name === 'share' && type === 'slash',
    );
    expect(share?.value).toBe(16 / 32);
    expect(share?.effects.map(({ source, bucket, value }) => [source.id, bucket, value])).toEqual([
      ['test-stance', 'damage.ips.slash', 0.25],
    ]);
    expect(plain.trace[0]?.perType.get('slash')).toBeCloseTo((13 / 32) * 100, 9);
  });

  it('takes each swing’s own time ÷ attack speed (T-16), at +0% and +50%', () => {
    const fast = measureOf({ stance: NEUTRAL, modules: [mod('fast', [add('fireRate', 0.5)])] });
    expect([combo.time, fast.stance?.time]).toEqual([3, expect.closeTo(3 / 1.5, 12)]);
    expect(fast.stance?.swings.map(({ at, seconds }) => [at, seconds])).toEqual([
      [0, expect.closeTo(1 / 1.5, 12)],
      [expect.closeTo(1 / 1.5, 12), expect.closeTo(2 / 1.5, 12)],
    ]);
  });

  it('shares the wiki’s time evenly where the game hasn’t timed each swing', () => {
    const library = makeLibrary([], { melee: MELEE });
    const timing = { library, weapon: must([...library.weapons.values()][0], 'The weapon') };
    const swings = [{ hits: [{ multiplier: 1, count: 1 }] }, { hits: [] }];
    expect(swingTimes({ input: 'neutral', duration: 3, swings }, timing)).toEqual([1.5, 1.5]);
    /** Without it, the class's typical swing: the median of neutral's 3 s ÷ 2 and forward's 1 s ÷ 1. */
    expect(swingTimes({ input: 'neutral', swings }, timing)).toEqual([1.25, 1.25]);
    const untimed = { ...timing, library: { ...library, stances: new Map() } };
    expect(swingTimes({ input: 'neutral', swings }, untimed)).toBeUndefined();
  });

  it('is the headline: a swing on average, and the combo’s DPS', () => {
    expect(neutral.perShot).toBeCloseTo(combo.perCombo / 2, 9);
    expect([neutral.burstDps, neutral.sustainedDps]).toEqual([combo.dps, combo.dps]);
    expect(plain.burstDps).toBeCloseTo(plain.perShot, 9);
  });

  it('forces each hit’s own procs: a Bleed each time the second swing’s first hit lands', () => {
    const [first, second] = combo.swings;
    expect(neutral.trace.map(statusesOf)).toEqual([[], ['bleed'], []]);
    expect(first?.dot).toBe(0);
    expect(second?.dot).toBeGreaterThan(0);
    expect(neutral.dot.burstDps).toBeCloseTo((second?.dot ?? 0) / 3, 9);
  });

  it('weighs its procs by its physical multipliers, through the quantized shares (T-14)', () => {
    const slashShare = measureBuild({
      attacks: [attackOf('normal', { fireRate: 1, ammoCost: 0, statusChance: 1 })],
      weaponChange: { melee: MELEE },
      build: { stance: NEUTRAL },
    }).trace[2]?.procs.find(({ status }) => status === 'bleed')?.count;
    expect(slashShare).toBeCloseTo(16 / 36, 12);
  });

  it('gives Toxic Lash the hit with its multiplier, once', () => {
    const lashOf = (setup: Setup) => measureOf({ ...setup, modules: [LASH] }).trace[1]?.perType;
    expect(lashOf({ stance: NEUTRAL })?.get('toxin')).toBeCloseTo(
      3 * (lashOf({})?.get('toxin') ?? 0),
      9,
    );
  });
});

describe('a stance’s combo that doesn’t work as written', () => {
  it.each([
    ['the library lacks', { id: 'nowhere', combo: 'neutral' }, { code: 'unknownStance' }],
    [
      'is of another class',
      { id: 'nikana-stance', combo: 'neutral' },
      { code: 'otherClassStance', stanceClass: 'nikana' },
    ],
    [
      'the stance doesn’t have',
      { id: 'test-stance', combo: 'forward-block' },
      { code: 'noStanceCombo', combo: 'forward-block' },
    ],
  ])(
    'warns of a stance or combo it %s, and leaves the headline as it was',
    (_name, stance, code) => {
      const { warnings, perShot, stance: result } = measureOf({ stance });
      expect(warnings).toContainEqual(expect.objectContaining(code));
      expect([perShot, result]).toEqual([plain.perShot, undefined]);
    },
  );

  it('times a combo the wiki doesn’t by its class’s typical swing, and says so (ABA-122)', () => {
    const { warnings, perShot, stance } = measureOf({
      stance: { id: 'test-stance', combo: 'block' },
    });
    expect(warnings).toContainEqual(expect.objectContaining({ code: 'approximateComboTime' }));
    expect([perShot, stance?.time, stance?.dps]).toEqual([
      plain.perShot,
      1.25,
      expect.closeTo(plain.perShot / 1.25, 9),
    ]);
    expect(neutral.warnings).not.toContainEqual(
      expect.objectContaining({ code: 'approximateComboTime' }),
    );
  });

  it('leaves out the wiki’s StatusMultiplier, and says so', () => {
    const { warnings } = measureOf({ stance: { id: 'test-stance', combo: 'forward' } });
    expect(warnings).toContainEqual(
      expect.objectContaining({ code: 'leftOut', what: 'statusMultiplier' }),
    );
  });
});
