import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId?: string;
  readonly modules?: readonly string[];
  readonly abilityStrength?: number;
  readonly abilityDuration?: number;
  readonly head?: boolean;
};

/** A rank 30 weapon's first attack, a Braton unless named, at a level 1 Lancer's body or head. */
const attackOf = ({ weaponId = 'braton', modules = [], head, ...ability }: Setup) => {
  const parsed = scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: modules.map((moduleId) => ({ moduleId })),
      ...ability,
    },
    enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
    aim: head === true ? { head: 1, body: 0 } : { head: 0, body: 1 },
  });
  return must(buildMetrics(parsed, library).byAttack[0], 'An attack');
};

const stats = (setup: Setup) => attackOf(setup).stats;
const hitOf = (setup: Setup) => must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;

/** A stat with the setup over the same weapon without its modules. */
const gain = (read: (setup: Setup) => number, setup: Setup) =>
  read(setup) / read({ ...setup, modules: [] });

const fireRate = (setup: Setup) => stats(setup).fireRate.value;
const reloadSpeed = (setup: Setup) => 1 / must(stats(setup).reloadTime, 'A reload').value;
const critChance = (setup: Setup) => hitOf(setup).crit.chance.value;
const critMultiplier = (setup: Setup) => stats(setup).critMultiplier.value;
const multishot = (setup: Setup) => stats(setup).multishot.value;
const base = (setup: Setup) =>
  hitOf(setup).trace.factors.find(({ name }) => name === 'base')?.value ?? 0;

const gram = 'gram-prime';

describe('ability buffs on fire rate and attack speed (ABA-347)', () => {
  it.each([1, 1.3])(
    'Redline at full battery: +75%% fire rate, +40%% attack speed, +50%% reload, × %d duration (T-121)',
    (abilityDuration) => {
      const setup = { modules: ['redline'], abilityDuration, abilityStrength: 2 };
      expect(gain(fireRate, setup)).toBeCloseTo(1 + 0.75 * abilityDuration, 9);
      const melee = { ...setup, weaponId: gram };
      expect(gain(fireRate, melee)).toBeCloseTo(1 + 0.4 * abilityDuration, 9);
      expect(gain(reloadSpeed, setup)).toBeCloseTo(1 + 0.5 * abilityDuration, 9);
    },
  );

  it('Penance: +35% fire rate and attack speed, +70% reload, × strength', () => {
    const setup = { modules: ['penance'], abilityStrength: 1.3 };
    expect(gain(fireRate, setup)).toBeCloseTo(1 + 0.35 * 1.3, 9);
    expect(gain(fireRate, { ...setup, weaponId: gram })).toBeCloseTo(1 + 0.35 * 1.3, 9);
    expect(gain(reloadSpeed, setup)).toBeCloseTo(1 + 0.7 * 1.3, 9);
  });

  it("Demonium's rune and Reservoirs' Haste Mote: +30% fire rate, the mote +20% attack speed", () => {
    expect(gain(fireRate, { modules: ['demonium-rune'] })).toBeCloseTo(1.3, 9);
    expect(gain(fireRate, { modules: ['reservoirs-haste-mote'] })).toBeCloseTo(1.3, 9);
    const melee = { weaponId: gram, modules: ['reservoirs-haste-mote'] };
    expect(gain(fireRate, melee)).toBeCloseTo(1.2, 9);
  });

  it('Warcry: its page’s 0.3 + 0.5 × 1.3 with Fury; subsumed +30%', () => {
    const fury = fireRate({ weaponId: gram, modules: ['fury'] });
    const both = fireRate({ weaponId: gram, modules: ['fury', 'warcry'], abilityStrength: 1.3 });
    expect(both / fury).toBeCloseTo((1 + 0.3 + 0.5 * 1.3) / 1.3, 9);
    expect(gain(fireRate, { weaponId: gram, modules: ['warcry-subsumed'] })).toBeCloseTo(1.3, 9);
  });

  it('Speed: +75% attack speed on melee alone, +25% reload', () => {
    expect(gain(fireRate, { weaponId: gram, modules: ['speed'] })).toBeCloseTo(1.75, 9);
    expect(gain(fireRate, { modules: ['speed'] })).toBeCloseTo(1, 12);
    expect(gain(reloadSpeed, { modules: ['speed'] })).toBeCloseTo(1.25, 9);
  });
});

describe('ability buffs on crits and multishot (ABA-347)', () => {
  it('Cathode Grace: +50% crit chance, added to Point Strike', () => {
    const setup = { modules: ['point-strike', 'cathode-grace'] };
    expect(critChance(setup)).toBeCloseTo(0.12 * (1 + 1.5 + 0.5), 9);
  });

  it('Shroud of Dynar: +2x crit multiplier × strength, +100% crit and status chance, all flat', () => {
    const setup = { weaponId: gram, modules: ['shroud-of-dynar'] };
    const plain = { weaponId: gram };
    expect(critMultiplier(setup)).toBeCloseTo(critMultiplier(plain) + 2, 9);
    expect(critChance(setup)).toBeCloseTo(critChance(plain) + 1, 9);
    const status = (each: Setup) => stats(each).statusChance.value;
    expect(status(setup)).toBeCloseTo(status(plain) + 1, 9);
  });

  it('Wrathful Advance: +200% crit chance after mods on melee; subsumed +100%', () => {
    const plain = critChance({ weaponId: gram });
    expect(critChance({ weaponId: gram, modules: ['wrathful-advance'] })).toBeCloseTo(plain + 2, 9);
    const subsumed = critChance({ weaponId: gram, modules: ['wrathful-advance-subsumed'] });
    expect(subsumed).toBeCloseTo(plain + 1, 9);
  });

  it('Grave Spirit and Empowered Quiver: crit damage added to Vital Sense', () => {
    const vital = critMultiplier({ modules: ['vital-sense'] }) / 2.2;
    const spirit = critMultiplier({ modules: ['vital-sense', 'grave-spirit'] });
    expect(spirit / vital).toBeCloseTo(1 + 1.2 + 0.5, 9);
    const quiver = critMultiplier({ modules: ['vital-sense', 'empowered-quiver'] });
    expect(quiver / vital).toBeCloseTo(1 + 1.2 + 1, 9);
  });

  it('Metronome: Opera +30% multishot added to Split Chamber, Forte +30% melee damage', () => {
    const both = multishot({ modules: ['split-chamber', 'metronome'] });
    expect(both / multishot({})).toBeCloseTo(1 + 0.9 + 0.3, 9);
    expect(gain(base, { weaponId: gram, modules: ['metronome'] })).toBeCloseTo(1.3, 9);
  });

  it('Blood Gambit: +75% multishot × strength beside Split Chamber, at most +200%; Corecracker x2', () => {
    const both = multishot({ modules: ['split-chamber', 'blood-gambit'], abilityStrength: 1.3 });
    expect(both / multishot({ abilityStrength: 1.3 })).toBeCloseTo(1 + 0.9 + 0.75 * 1.3, 9);
    const gambit = { modules: ['blood-gambit'] };
    expect(gain(multishot, { ...gambit, abilityStrength: 2.67 })).toBeCloseTo(3, 9);
    const corecracker = { ...gambit, weaponId: 'corecracker' };
    expect(gain(multishot, { ...corecracker, abilityStrength: 1.3 })).toBeCloseTo(1 + 1.5 * 1.3, 9);
    expect(gain(multishot, { ...corecracker, abilityStrength: 2.67 })).toBeCloseTo(5, 9);
    expect(gain(multishot, { ...gambit, weaponId: gram })).toBeCloseTo(1, 12);
  });
});

describe('augments and passives on crits (ABA-347)', () => {
  it('Biting Frost: +200% crit chance and damage, not by strength', () => {
    const setup = { modules: ['biting-frost'], abilityStrength: 2 };
    expect(gain(critChance, setup)).toBeCloseTo(3, 9);
    expect(gain(critMultiplier, setup)).toBeCloseTo(3, 9);
  });

  it("Champion's Blessing +350%, Critical Surge +250%, at their most", () => {
    expect(gain(critChance, { modules: ['champions-blessing'] })).toBeCloseTo(4.5, 9);
    expect(gain(critChance, { modules: ['critical-surge'] })).toBeCloseTo(3.5, 9);
  });

  it('Enraged: +350% damage and crit chance on Valkyr Talons', () => {
    const setup = { weaponId: 'valkyr-talons', modules: ['enraged'] };
    expect(gain(critChance, setup)).toBeCloseTo(4.5, 9);
    expect(gain(base, setup)).toBeCloseTo(4.5, 9);
  });

  it("Primal Rage: its page's Iron Staff, 25% × (1 + 150%)", () => {
    const setup = { weaponId: 'iron-staff', modules: ['primal-rage'] };
    expect(critChance(setup)).toBeCloseTo(0.25 * 2.5, 9);
  });

  it("Smoke Shadow: its page's Vectis with Point Strike, 25% × (1 + 1.5 + 1.5)", () => {
    const setup = { weaponId: 'vectis', modules: ['point-strike', 'smoke-shadow'] };
    expect(critChance(setup)).toBeCloseTo(1, 9);
  });

  it("Teeming Virulence: its page's Snipetron with Point Strike, 30% × (1 + 150% + 200%)", () => {
    const setup = { weaponId: 'snipetron', modules: ['point-strike', 'teeming-virulence'] };
    expect(critChance(setup)).toBeCloseTo(0.3 * 4.5, 9);
  });

  it('Tharros Lethality: +100% crit damage on the enemy, × strength', () => {
    const setup = { modules: ['tharros-lethality'], abilityStrength: 1.5 };
    expect(gain(critMultiplier, setup)).toBeCloseTo(2.5, 9);
  });

  it('the passives: Cyte-09 +300% on weak points, Nyx +200%, Yareli +200%, Zephyr +150%', () => {
    expect(gain(critChance, { modules: ['cyte-09-practiced-aim'], head: true })).toBeCloseTo(4, 9);
    expect(gain(critChance, { modules: ['cyte-09-practiced-aim'] })).toBeCloseTo(1, 12);
    expect(gain(critChance, { modules: ['nyx-thrive-in-chaos'] })).toBeCloseTo(3, 9);
    const lex = { weaponId: 'lex', modules: ['yareli-critical-flow'] };
    expect(gain(critChance, lex)).toBeCloseTo(3, 9);
    expect(gain(critChance, { modules: ['zephyr-airborne'] })).toBeCloseTo(2.5, 9);
  });
});

describe('ability buffs on damage', () => {
  it("Shooting Gallery: its page's Lex with Hornet Strike and Intensify, 130 × (1 + 2.2 + 0.25 × 1.3)", () => {
    const setup = { weaponId: 'lex', modules: ['hornet-strike', 'shooting-gallery'] };
    expect(base({ ...setup, abilityStrength: 1.3 })).toBeCloseTo(458.25, 9);
  });
});
