import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Weapon } from '#data/schema/weapon.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library, seedWeapons } from './realAttack.ts';

const weapons = seedWeapons;

/** The seed melee weapons, unmodded, on the body of the neutral dummy. */
const metricsOf = (weaponId: string, build: object = {}, assumptions = {}) => {
  const parsed = scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, modules: [], ...build },
    enemy: { ...scenario.enemy, id: 'neutral-dummy' },
    aim: { head: 0, body: 1 },
  });
  return buildMetrics(parsed, library, assumptions);
};

const MELEE = seedWeapons.filter(({ melee }) => melee !== undefined);

/** A base crit multiplier as the game stores it. */
const stored = (multiplier: number) => (Math.round((multiplier * 4095) / 32) * 32) / 4095;

/** Gram Prime: 300 a swing and 1,800 a heavy attack, 32% crit at 2.6x, 0.8 swings a second. */
const GRAM_SWING = 300 * (1 + 0.32 * (stored(2.6) - 1));
const GRAM_HEAVY = 6 * GRAM_SWING;

describe('Gram Prime’s melee DPS, by hand (BIBLE §12)', () => {
  it('swings at its attack speed: 0.8 a second', () => {
    expect(metricsOf('gram-prime').sustainedDps).toBeCloseTo(GRAM_SWING * 0.8, 6);
  });

  it.each([
    [0, 1],
    [120, 7],
    [220, 12],
  ])('does a heavy attack at %s hits, %sx, every 1.1 + 1.25 s', (combo, multiplier) => {
    const { byAttack } = metricsOf('gram-prime', { combo });
    const heavy = must(
      byAttack.find(({ attackId }) => attackId === 'heavy'),
      'A heavy attack',
    );
    expect(heavy.sustainedDps).toBeCloseTo((multiplier * GRAM_HEAVY) / 2.35, 6);
  });

  it('swings 20 times to 2x, then a heavy attack, every 25 + 2.35 s', () => {
    const rotation = must(metricsOf('gram-prime', { heavyAt: 2 }).rotation, 'A rotation');
    expect(rotation.cycleTime).toBeCloseTo(27.35, 9);
    expect(rotation.dps).toBeCloseTo((20 * GRAM_SWING + 2 * GRAM_HEAVY) / 27.35, 6);
  });
});

const dps = (value: number) => Math.round(value).toString();

const heavyDps = (weaponId: string, heavyId: string | undefined, combo: number) =>
  metricsOf(weaponId, { combo }).byAttack.find(({ attackId }) => attackId === heavyId)
    ?.sustainedDps ?? 0;

/** Normal DPS; the heavy attack's at 1x, 7x and 12x; a rotation's to 2x, 7x and 12x. */
const lineOf = (weaponId: string) => {
  const normal = metricsOf(weaponId).sustainedDps;
  const rotations = [2, 7, 12].map((heavyAt) => metricsOf(weaponId, { heavyAt }).rotation);
  // The first heavy attack: the first step that isn't a swing, as a second one follows it (ABA-396).
  const [swing, ...rest] = rotations[0]?.steps ?? [];
  const heavyId = rest.find(({ attackId }) => attackId !== swing?.attackId)?.attackId;
  const heavies = [0, 120, 220].map((combo) => dps(heavyDps(weaponId, heavyId, combo)));
  const rotating = rotations.map((rotation) => dps(rotation?.dps ?? 0));
  return `${weaponId}: normal ${dps(normal)}, ${heavyId} ${heavies.join('/')}, rotation ${rotating.join('/')}`;
};

describe('every seed melee weapon (BIBLE §12)', () => {
  it.each(MELEE.map(({ id }) => id))('%s has a rotation, each step with its trace', (weaponId) => {
    const rotation = must(metricsOf(weaponId, { heavyAt: 7 }).rotation, 'A rotation');
    for (const { trace } of rotation.steps) expect(trace.length).toBeGreaterThan(0);
  });

  it('gives normal, heavy and rotation DPS', () => {
    const lines = MELEE.map(({ id }) => lineOf(id));
    expect(lines).toMatchInlineSnapshot(`
      [
        "gram-prime: normal 363, heavy 1159/8111/13904, rotation 531/483/478",
        "nikana-prime: normal 307, heavy 996/6975/11957, rotation 427/391/388",
        "orthos-prime: normal 353, heavy 1031/7219/12375, rotation 512/468/464",
        "heat-dagger: normal 174, heavy 671/4696/8051, rotation 246/223/221",
        "innodem: normal 329, heavy 1267/8869/15204, rotation 464/421/417",
        "glaive-prime: normal 250, throw 1244/6966/11735, rotation 343/306/302",
        "exalted-umbra-blade: normal 447, heavy 798/5589/9581, rotation 527/511/509",
      ]
    `);
  });
});

describe('an exalted weapon and ability strength (BIBLE §13, ABA-123)', () => {
  it('deals × its warframe’s strength if exaltedScalesWithStrength, which the trace names (T-82)', () => {
    const at = (abilityStrength: number, exaltedScalesWithStrength = true) =>
      metricsOf('exalted-umbra-blade', { abilityStrength }, { exaltedScalesWithStrength });
    const [plain, strong] = [at(1), at(1.5)];
    expect(at(1.5, false).perShot).toBe(plain.perShot);
    expect(strong.perShot).toBeCloseTo(1.5 * plain.perShot, 9);
    const base = strong.trace[0]?.factors.find(({ name }) => name === 'base');
    expect(base?.effects.map(({ source, op, value }) => [source.id, op, value])).toEqual([
      ['exalted-umbra-blade', 'STACKING_MULTIPLY', expect.closeTo(0.5, 12)],
    ]);
  });
});

it('the seed melee weapons carry their melee numbers, as the wiki gives them (BIBLE §12)', () => {
  const totalOf = ({ damage }: Weapon['attacks'][number]) =>
    Math.round(Object.values(damage).reduce((sum, value) => sum + value, 0));
  const heavyOf = (attacks: Weapon['attacks']) => {
    const heavy = attacks.find(({ id }) => id === 'heavy');
    const slide = attacks.find(({ id }) => id === 'slide');
    const hitsOf = ({ linkedAttacks = [] }: NonNullable<typeof heavy>) =>
      attacks.filter(({ id }) => linkedAttacks.includes(id));
    const heavyText =
      heavy === undefined
        ? 'no heavy'
        : `heavy ${[heavy, ...hitsOf(heavy)].map(totalOf).join(' + ')} after ${heavy.chargeTime ?? 0} s`;
    return `${heavyText}, slide ${slide === undefined ? 'none' : totalOf(slide)}`;
  };
  const melee = weapons.flatMap(({ name, melee, attacks, scalesWithAbilityStrength }) =>
    melee === undefined
      ? []
      : [
          [
            name,
            `range ${melee.range} m, combo ${melee.comboDuration} s, follow-through ${melee.followThrough}`,
            heavyOf(attacks),
            `stance ${melee.stanceClass}${scalesWithAbilityStrength === true ? ', scales with ability strength' : ''}`,
          ].join(' | '),
        ],
  );
  expect(melee).toMatchInlineSnapshot(`
    [
      "Gram Prime | range 2.9 m, combo 5 s, follow-through 0.6 | heavy 1800 after 1.1 s, slide 600 | stance heavy-blade",
      "Nikana Prime | range 2.5 m, combo 5 s, follow-through 0.7 | heavy 990 after 0.5 s, slide 396 | stance nikana",
      "Orthos Prime | range 3 m, combo 5 s, follow-through 0.6 | heavy 1404 after 0.9 s, slide 468 | stance polearm",
      "Heat Dagger | range 1.75 m, combo 5 s, follow-through 0.9 | heavy 520 + 520 after 0.4 s, slide 416 | stance dagger",
      "Innodem | range 1.8 m, combo 5 s, follow-through 0.9 | heavy 900 + 900 after 0.4 s, slide 720 | stance dagger",
      "Glaive Prime | range 1.25 m, combo 5 s, follow-through 0.7 | no heavy, slide 328 | stance glaive",
      "Exalted Umbra Blade | range 2.8 m, combo 5 s, follow-through 1 | heavy 1250 after 0.6 s, slide 536 | stance exalted-blade, scales with ability strength",
    ]
  `);
});
