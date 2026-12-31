import { describe, expect, it } from 'vitest';

import { luaModule } from './lua';
import type { LuaTable } from './lua';
import { meleeOf } from './melee';
import type { Note } from './read';
import { notesFor } from './read';

const meleeFrom = (lua: string) => {
  const notes: Note[] = [];
  const weapon = meleeOf(luaModule(`return ${lua}`) as LuaTable, {
    notes: notesFor('Melee', notes),
    gameVersion: '44.1.4.1',
    procs: new Map([['impact', 'knockback']]),
  });
  const attacks = weapon.attacks as readonly Record<string, unknown>[];
  return { weapon, attacks, notes: notes.map(({ field, value }) => `${field}: ${value}`) };
};

const weaponOf = (weaponClass: string) => `{
  Name = "Sharp Thing", Class = "${weaponClass}", MaxRank = 30, MeleeRange = 2, ComboDur = 5,
  FollowThrough = 0.7, WindUp = 0.4, HeavyAttack = 200, SlideAttack = 300,
  CompatibilityTags = { "DAGGERS_STANCE" },
  Attacks = {
    { AttackName = "Normal Attack", Damage = { Impact = 20, Slash = 80 }, CritChance = 0.1,
      CritMultiplier = 2, StatusChance = 0.2, FireRate = 1 },
    { AttackName = "Slam Attack", Damage = { Impact = 300 }, CritChance = 0.1, CritMultiplier = 2,
      StatusChance = 0.2, FireRate = 1, ShotType = "AoE", Range = 5,
      Falloff = { StartRange = 0, EndRange = 5, Reduction = 0.5 }, ForcedProcs = { "Impact" } },
    { AttackName = "Odd Swing", Damage = { Heat = 1 } },
  },
}`;

describe('a wiki melee weapon, as our weapon (ABA-156)', () => {
  it('splits a dagger’s heavy attack into two hits of 250%, the first with its procs', () => {
    const { attacks } = meleeFrom(weaponOf('Dagger'));
    expect(attacks.map(({ id }) => id)).toEqual([
      'normal',
      'heavy',
      'heavy-second-hit',
      'second-heavy',
      'second-heavy-second-hit',
      'slide',
      'slam',
    ]);
    expect(attacks[1]).toMatchObject({
      damage: { impact: 50, slash: 200 },
      trigger: 'charge',
      chargeTime: 0.4,
      afterCharge: 'fireDelay',
      forcedProcs: [
        { status: 'knockback', count: 1 },
        { status: 'bleed', count: 1 },
      ],
      linkedAttacks: ['heavy-second-hit'],
      flags: ['canHeadshot', 'canCrit', 'heavy'],
    });
    expect(attacks[2]).toMatchObject({ damage: { impact: 50, slash: 200 }, trigger: 'semi' });
    expect(attacks[2]).not.toHaveProperty('forcedProcs');
  });

  it('scales the heavy and slide attacks to the wiki’s totals, and slams fall in a line', () => {
    const { weapon, attacks } = meleeFrom(weaponOf('Heavy Blade'));
    expect(weapon).toMatchObject({
      slot: 'melee',
      class: ['heavy-blade'],
      melee: { range: 2, comboDuration: 5, followThrough: 0.7, stanceClass: 'heavy-blade' },
    });
    expect(attacks.find(({ id }) => id === 'heavy')).toMatchObject({
      damage: { impact: 40, slash: 160 },
      forcedProcs: [{ status: 'lifted', count: 1 }],
    });
    expect(attacks.find(({ id }) => id === 'slide')).toMatchObject({
      damage: { impact: 60, slash: 240 },
      comboPoints: 2,
      flags: ['canHeadshot', 'canCrit', 'slide'],
    });
    expect(attacks.find(({ id }) => id === 'slam')).toMatchObject({
      aoe: { radius: 5, curve: 'linear' },
      comboPoints: 2,
      flags: ['isAoE', 'canCrit', 'slam'],
    });
  });

  it('notes an attack it has no rule for, and a class whose heavy procs it doesn’t know', () => {
    const { notes } = meleeFrom(weaponOf('Glaive'));
    expect(notes).toEqual([
      'leftOut.Odd Swing.Attacks: "no rule"',
      'Heavy Attack.ForcedProcs: "glaive"',
    ]);
  });

  it('gives an exalted weapon the stance of its family, where it has one (ABA-447)', () => {
    const stanceOf = (weaponClass: string, family: string) => {
      const lua = weaponOf(weaponClass).replace('Name =', `Family = "${family}", Name =`);
      return (meleeFrom(lua).weapon['melee'] as Record<string, unknown>)['stanceClass'];
    };
    expect(stanceOf('Exalted Weapon', 'Iron Staff')).toBe('iron-staff');
    expect(stanceOf('Exalted Weapon', 'Whipclaw')).toBe('exalted-weapon');
    expect(stanceOf('Staff', 'Iron Staff')).toBe('staff');
  });

  it('swings Shattered Lash’s thrust as its normal attack, and its sweep as one of its own', () => {
    const lash = weaponOf('Exalted Weapon')
      .replace('"Normal Attack"', '"Damage"')
      .replace('"Odd Swing"', '"Arcing Damage"');
    const { attacks } = meleeFrom(lash);
    expect(attacks.map(({ id }) => id)).toEqual([
      'normal',
      'heavy',
      'slide',
      'slam',
      'arcing-damage',
    ]);
    expect(attacks.at(-1)).toMatchObject({
      name: 'Arcing Damage',
      damage: { heat: 1 },
      trigger: 'semi',
    });
  });

  it('gives a machete’s heavy attack its four hits of 125%, the third with Bleed (ABA-290)', () => {
    const { attacks, notes } = meleeFrom(weaponOf('Machete'));
    const later = ['heavy-second-hit', 'heavy-third-hit', 'heavy-fourth-hit'];
    expect(notes).toEqual(['leftOut.Odd Swing.Attacks: "no rule"']);
    expect(attacks.map(({ id }) => id)).toEqual([
      'normal',
      'heavy',
      ...later,
      'second-heavy',
      'slide',
      'slam',
    ]);
    expect(attacks[1]).toMatchObject({ damage: { impact: 25, slash: 100 }, linkedAttacks: later });
    expect(attacks[1]).not.toHaveProperty('forcedProcs');
    expect(attacks[3]).toMatchObject({
      name: 'Heavy Attack Third Hit',
      damage: { impact: 25, slash: 100 },
      forcedProcs: [{ status: 'bleed', count: 1 }],
      flags: ['canHeadshot', 'canCrit', 'heavy'],
    });
    expect(attacks[2]).not.toHaveProperty('forcedProcs');
  });

  it('fires a gunblade’s gun on a heavy attack and its combos’ ranged hits (ABA-395, ABA-470)', () => {
    const gun = `{ AttackName = "Ranged Attack", Damage = { Blast = 80 }, Multishot = 10,
      ShotType = "Hit-Scan", CritChance = 0.24, CritMultiplier = 2.2, StatusChance = 0.09,
      FireRate = 1, PunchThrough = 1, ChargeTime = 0.39, ForcedProcs = { "Impact" },
      Falloff = { StartRange = 10, EndRange = 30, Reduction = 0.9375 } },
    { AttackName = "Odd Swing"`;
    const gunblade = weaponOf('Gunblade').replace('{ AttackName = "Odd Swing"', gun);
    const { weapon, attacks } = meleeFrom(gunblade);
    expect(attacks[1]).toMatchObject({
      damage: { blast: 320 },
      multishot: 10,
      shotType: 'hitscan',
      critChance: 0.24,
      statusChance: 0.09,
      punchThrough: 1,
      falloff: { start: 10, end: 30, minPct: 0.0625 },
      trigger: 'charge',
      chargeTime: 0.4,
    });
    expect(attacks[1]).not.toHaveProperty('forcedProcs');
    // Two shots of 400%, and none of the Melee page's 100% Ragdoll hits (T-130).
    expect(attacks.map(({ id }) => id).filter((id) => String(id).startsWith('heavy'))).toEqual([
      'heavy',
      'heavy-second-hit',
    ]);
    // The gun itself, a shot of all its pellets that only a combo's ranged hit fires.
    expect(weapon['melee']).toMatchObject({ ranged: 'ranged-attack' });
    expect(attacks.find(({ id }) => id === 'ranged-attack')).toMatchObject({
      damage: { blast: 80 },
      multishot: 10,
      inCombo: true,
    });
    expect(meleeFrom(weaponOf('Gunblade')).notes).toContain('Heavy Attack.Ranged Attack: "none"');
  });

  it('fires a bayonet’s Gunshot on its combos’ ranged hits (Harrowing Spire’s page, ABA-472)', () => {
    const shot = `{ AttackName = "Gunshot", Damage = { Puncture = 182 }, ShotType = "Projectile",
      CritChance = 0.4, CritMultiplier = 3.2, StatusChance = 0.2, FireRate = 1 },
    { AttackName = "Odd Swing"`;
    const { weapon, attacks } = meleeFrom(
      weaponOf('Bayonet').replace('{ AttackName = "Odd Swing"', shot),
    );
    expect(weapon['melee']).toMatchObject({ ranged: 'gunshot' });
    expect(attacks.find(({ id }) => id === 'gunshot')).toMatchObject({ inCombo: true });
  });

  it('gives each class its second heavy attack, from the second column (ABA-396)', () => {
    const second = (weaponClass: string) => {
      const { attacks } = meleeFrom(weaponOf(weaponClass));
      return attacks.filter(({ id }) => String(id).startsWith('second-heavy'));
    };
    const [machete] = second('Machete');
    expect(machete).toMatchObject({
      name: 'Second Heavy Attack',
      damage: { impact: 100, slash: 400 },
      trigger: 'charge',
      chargeTime: 0.4,
      forcedProcs: [{ status: 'knockdown', count: 1 }],
      flags: ['canHeadshot', 'canCrit', 'heavy'],
    });
    expect(machete).not.toHaveProperty('linkedAttacks');
    const [first, middle] = second('Dual Nikanas').map(({ damage, linkedAttacks }) => ({
      damage,
      linkedAttacks,
    }));
    expect(first).toEqual({
      damage: { impact: 20, slash: 80 },
      linkedAttacks: ['second-heavy-second-hit', 'second-heavy-third-hit'],
    });
    expect(middle).toEqual({ damage: { impact: 40, slash: 160 }, linkedAttacks: undefined });
    // The class's 6x, not the data's own total of 2x (T-131).
    expect(second('Heavy Blade')).toMatchObject([
      { damage: { impact: 120, slash: 480 }, forcedProcs: [{ status: 'knockdown', count: 1 }] },
    ]);
    expect(second('Exalted Weapon')).toEqual([]);
  });

  it('knocks down with both of a scythe’s heavy attacks, as Pavel’s Harmony does (ABA-659)', () => {
    const { attacks } = meleeFrom(weaponOf('Scythe'));
    const forcedProcs = [
      { status: 'bleed', count: 1 },
      { status: 'knockdown', count: 1 },
    ];
    for (const id of ['heavy', 'second-heavy']) {
      expect(attacks.find((attack) => attack['id'] === id)).toMatchObject({ forcedProcs });
    }
  });

  it('makes an Incarnon weapon’s unmapped attack its form, as the Incarnon page times it', () => {
    const innodem = weaponOf('Dagger')
      .replace('Name = "Sharp Thing"', 'Name = "Innodem", Traits = { "Zariman", "Incarnon" }')
      .replace(
        'Damage = { Heat = 1 }',
        'Damage = { Radiation = 360 }, ShotType = "Projectile", ShotSpeed = 60, Range = 21',
      );
    const { weapon, attacks } = meleeFrom(innodem);
    expect(attacks.map(({ id }) => id)).not.toContain('odd-swing');
    expect(weapon).toMatchObject({
      incarnon: {
        attacks: [{ id: 'odd-swing', shotType: 'projectile', projectileSpeed: 60, range: 21 }],
        charge: { source: 'heavyAtCombo', combo: 5, duration: 90 },
      },
    });
  });

  it('gives a Genesis form, which the data gives a duration, no attacks of its own (ABA-481)', () => {
    const genesis = weaponOf('Dagger').replace(
      'MaxRank = 30,',
      'MaxRank = 30, IncarnonDuration = 180,',
    );
    expect(meleeFrom(genesis).weapon['incarnon']).toEqual({
      attacks: [],
      charge: { source: 'heavyAtCombo', combo: 6, duration: 180 },
      evolutions: [],
    });
    expect(meleeFrom(weaponOf('Dagger')).weapon).not.toHaveProperty('incarnon');
  });

  it('gives an Incarnon weapon a form with no attacks of its own, as its page times it (ABA-483)', () => {
    const praedos = weaponOf('Tonfa')
      .replace('Name = "Sharp Thing"', 'Name = "Praedos", Traits = { "Zariman", "Incarnon" }')
      .replace('{ AttackName = "Odd Swing", Damage = { Heat = 1 } },', '');
    expect(meleeFrom(praedos).weapon['incarnon']).toEqual({
      attacks: [],
      charge: { source: 'heavyAtCombo', combo: 5, duration: 90 },
      evolutions: [],
    });
  });

  it('links a throw’s bounce explosion, which none sets off without Volatile Rebound, and bounces it 3 times', () => {
    const explosion = (name: string) => `{ AttackName = "${name}", Damage = { Blast = 190 },
      CritChance = 0.1, CritMultiplier = 2, StatusChance = 0.2, FireRate = 1, ShotType = "AoE",
      Falloff = { StartRange = 0, EndRange = 4.8, Reduction = 0.4 } },`;
    const glaive = weaponOf('Glaive').replace(
      '{ AttackName = "Odd Swing", Damage = { Heat = 1 } },',
      `{ AttackName = "Throw", Damage = { Slash = 100 }, CritChance = 0.1, CritMultiplier = 2,
        StatusChance = 0.2, FireRate = 1, ShotType = "Thrown", Range = 30 },
      ${explosion('Throw Bounce Explosion')} ${explosion('Throw Recall Explosion')}`,
    );
    const { attacks } = meleeFrom(glaive);
    const byId = new Map(attacks.map((attack) => [attack['id'], attack]));
    expect(byId.get('throw')).toMatchObject({
      bounces: 3,
      linkedAttacks: ['throw-bounce-explosion', 'throw-recall-explosion'],
    });
    expect(byId.get('throw-bounce-explosion')).toMatchObject({
      multishot: 0,
      shotType: 'aoe',
      flags: ['isAoE', 'canCrit', 'bounce'],
    });
    expect(byId.get('throw-recall-explosion')).toMatchObject({
      multishot: 1,
      flags: ['isAoE', 'canCrit', 'heavy'],
    });
  });
});
