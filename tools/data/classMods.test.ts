import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = { readonly weaponId: string; readonly modules?: readonly string[] };

/** A rank 30 weapon's attacks at a level 1 Lancer, every switch at its most. */
const attacksOf = ({ weaponId, modules = [] }: Setup) => {
  const build = {
    ...scenario.build,
    weaponId,
    modules: modules.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'on', overrides: [] },
  };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  return buildMetrics(scenarioSchema.parse({ ...scenario, build, enemy }), library).byAttack;
};

type Attack = ReturnType<typeof attacksOf>[number];

/** What one of the weapon's attacks reads with the modules, over what it reads without. */
const ratioOf = (setup: Setup, read: (attack: Attack) => number, attackId?: string) => {
  const pick = (attacks: readonly Attack[]) =>
    must(
      attackId === undefined ? attacks[0] : attacks.find((each) => each.attackId === attackId),
      attackId ?? 'An attack',
    );
  return read(pick(attacksOf(setup))) / read(pick(attacksOf({ weaponId: setup.weaponId })));
};

const perShot = ({ perShot }: Attack) => perShot;
const multishot = ({ stats }: Attack) => stats.multishot.value;
const fireRate = ({ stats }: Attack) => stats.fireRate.value;
const critChance = ({ stats }: Attack) => stats.critChance.value;
const statusChance = ({ stats }: Attack) => stats.statusChance.value;
const magazine = ({ stats }: Attack) => must(stats.magazine, 'A magazine').value;
const reloadTime = ({ stats }: Attack) => must(stats.reloadTime, 'A reload').value;

describe('the bow mods (their pages, ABA-524)', () => {
  it('Split Flights: +100% multishot a hit, 4 at most, x5 on a Paris', () => {
    expect(ratioOf({ weaponId: 'paris', modules: ['split-flights'] }, multishot)).toBeCloseTo(5, 9);
  });
});

describe('Power Throw: +100% a consecutive throw, 3 at most, on the throw alone (its page, ABA-524)', () => {
  const power = { weaponId: 'glaive-prime', modules: ['power-throw'] };

  it('takes a Glaive Prime’s throw with its explosions x4, and its slam and swing not at all', () => {
    expect(ratioOf(power, perShot, 'throw')).toBeCloseTo(4, 9);
    expect(ratioOf(power, perShot, 'heavy-slam')).toBeCloseTo(1, 9);
    expect(ratioOf(power, perShot, 'normal')).toBeCloseTo(1, 9);
  });

  it('adds 2 m of punch through, and its Flawed one 1.3 m and x3', () => {
    const flawed = { weaponId: 'glaive-prime', modules: ['flawed-power-throw'] };
    const through = (setup: Setup) =>
      must(
        attacksOf(setup).find(({ attackId }) => attackId === 'throw'),
        'The throw',
      ).stats.punchThrough.value;
    expect(through(power) - through({ weaponId: 'glaive-prime' })).toBeCloseTo(2, 9);
    expect(through(flawed) - through({ weaponId: 'glaive-prime' })).toBeCloseTo(1.3, 9);
    expect(ratioOf(flawed, perShot, 'throw')).toBeCloseTo(1 + 3 * 0.667, 9);
  });

  it('leaves the glaive as it is with Combo Fury or Mark of the Beast, the secondary’s', () => {
    const glaive = { weaponId: 'glaive-prime', modules: ['combo-fury', 'mark-of-the-beast'] };
    expect(ratioOf(glaive, perShot, 'throw')).toBeCloseTo(1, 9);
  });
});

describe('the buffs a glaive or a Tome gives another weapon (their pages, ABA-524)', () => {
  it('Combo Fury: +100% reload speed and magazine to a Lex', () => {
    const fury = { weaponId: 'lex', modules: ['combo-fury-buff'] };
    expect(ratioOf(fury, reloadTime)).toBeCloseTo(0.5, 9);
    expect(ratioOf(fury, magazine)).toBeCloseTo(2, 9);
  });

  it('Mark of the Beast: +120% critical and status chance to a Lex', () => {
    const mark = { weaponId: 'lex', modules: ['mark-of-the-beast-buff'] };
    expect(ratioOf(mark, critChance)).toBeCloseTo(2.2, 9);
    expect(ratioOf(mark, statusChance)).toBeCloseTo(2.2, 9);
  });

  it('Lohk Canticle: +30% fire rate to the Grimoire, and as a buff to a Braton', () => {
    expect(ratioOf({ weaponId: 'grimoire', modules: ['lohk-canticle'] }, fireRate)).toBeCloseTo(
      1.3,
      9,
    );
    expect(ratioOf({ weaponId: 'braton', modules: ['lohk-canticle-buff'] }, fireRate)).toBeCloseTo(
      1.3,
      9,
    );
  });
});

describe('Flawed Sure Shot, whose wiki type is a typo (its page, ABA-524)', () => {
  it('gives a Lex +4% status chance', () => {
    expect(ratioOf({ weaponId: 'lex', modules: ['flawed-sure-shot'] }, statusChance)).toBeCloseTo(
      1.04,
      9,
    );
  });
});

describe('Thunderbolt and Concealed Explosives: a chance of 250 Blast a projectile (their pages, ABA-527, ABA-528)', () => {
  /** A weapon's shot at the neutral dummy with the mod, less what it is without. */
  const boltOf = (weaponId: string, moduleId = 'thunderbolt', beside: readonly string[] = []) => {
    const shot = (modules: readonly string[]) => {
      const build = {
        ...scenario.build,
        weaponId,
        modules: modules.map((moduleId) => ({ moduleId })),
      };
      const enemy = { ...scenario.enemy, id: 'neutral-dummy' };
      const parsed = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
      return must(buildMetrics(parsed, library).byAttack[0], 'A shot').perShot;
    };
    return shot([moduleId, ...beside]) - shot(beside);
  };

  it('adds 30% of 250 to a Paris’s arrow, which no damage mod raises', () => {
    expect(boltOf('paris')).toBeCloseTo(0.3 * 250, 9);
  });

  it('comes of a Kuva Bramma’s arrow alone, not its bombs', () => {
    expect(boltOf('kuva-bramma')).toBeCloseTo(0.3 * 250, 9);
  });

  it('adds 80% of 250 to each of a Hikou Prime’s throws, whatever its damage mods', () => {
    const explosives = (beside?: readonly string[]) =>
      boltOf('hikou-prime', 'concealed-explosives', beside);
    expect(explosives()).toBeCloseTo(0.8 * 250, 9);
    expect(explosives(['hornet-strike', 'heated-charge'])).toBeCloseTo(0.8 * 250, 9);
    expect(explosives(['barrel-diffusion'])).toBeCloseTo(2.2 * 0.8 * 250, 9);
  });

  it('adds 20% of 250 to a Bolto’s bolt with Entropy Spike (its page, ABA-533)', () => {
    expect(boltOf('bolto', 'entropy-spike')).toBeCloseTo(0.2 * 250, 9);
  });
});

describe('the Amalgam mods that are the plain mod with less (their pages, ABA-533)', () => {
  it('Barrel Diffusion: +109.5% multishot, which its text rounds', () => {
    const lex = { weaponId: 'lex', modules: ['amalgam-barrel-diffusion'] };
    expect(ratioOf(lex, multishot)).toBeCloseTo(2.095, 9);
  });

  it('Shotgun Barrage: +85% fire rate', () => {
    const hek = { weaponId: 'hek', modules: ['amalgam-shotgun-barrage'] };
    expect(ratioOf(hek, fireRate)).toBeCloseTo(1.85, 9);
  });
});

describe('the Amalgam mods’ buffs, another weapon’s (their pages, ABA-541)', () => {
  it('Furax Body Count: +45% fire rate, beside a Lex’s own mods', () => {
    const lex = { weaponId: 'lex', modules: ['amalgam-furax-body-count-buff'] };
    expect(ratioOf(lex, fireRate)).toBeCloseTo(1.45, 9);
    expect(
      ratioOf({ weaponId: 'lex', modules: [...lex.modules, 'gunslinger'] }, fireRate),
    ).toBeCloseTo(1 + 0.45 + 0.72, 9);
  });

  it('Ripkas True Steel: +20% reload speed on a Hek', () => {
    const hek = { weaponId: 'hek', modules: ['amalgam-ripkas-true-steel-buff'] };
    expect(ratioOf(hek, reloadTime)).toBeCloseTo(1 / 1.2, 9);
  });
});
