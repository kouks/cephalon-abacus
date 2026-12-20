import { describe, expect, it } from 'vitest';

import { gunOf } from './gun';
import { luaModule } from './lua';
import type { LuaTable } from './lua';
import { formAttacksOf } from './overrides';
import type { Note } from './read';
import { notesFor } from './read';

const gunFrom = (lua: string) => {
  const notes: Note[] = [];
  const gun = gunOf(luaModule(`return ${lua}`) as LuaTable, {
    notes: notesFor('Gun', notes),
    gameVersion: '44.1.4.1',
    procs: new Map([['impact', 'knockback']]),
  });
  return { gun, notes: notes.map(({ field, value }) => `${field}: ${value}`) };
};

const LAUNCHER = `{
  Name = "Big Gun", Link = "Big Gun", Slot = "Primary", Class = "Launcher", MaxRank = 30,
  Magazine = 5, Reload = 2.5, AmmoMax = math.huge, Trigger = "Active", IncarnonChargeGain = 3,
  Zoom = { "3x Zoom (+30% Headshot Damage)", "6x (+20% Reload Speed)" },
  Attacks = {
    { AttackIndex = 1, AttackName = "Normal Attack", Damage = { Impact = 75 }, AmmoCost = 1,
      CritChance = 0.1, CritMultiplier = 2, StatusChance = 0.1, FireRate = 1, Multishot = 1,
      ShotType = "Projectile", ShotSpeed = 20, PunchThrough = 0, ForcedProcs = { "Impact", "Stagger", "Frenzy" } },
    { AttackIndex = 2, AttackParentIndex = 1, AttackName = "Grenade Detonation",
      Damage = { Blast = 350 }, CritChance = 0.1, CritMultiplier = 2, StatusChance = 0.1,
      FireRate = 1, Multishot = 1, ShotType = "AoE", Range = 4,
      Falloff = { StartRange = 0, EndRange = 4, Reduction = 0.8 } },
    { AttackIndex = 3, AttackName = "Incarnon Form", Damage = { Heat = 50 }, CritChance = 0.3,
      CritMultiplier = 3, StatusChance = 0.2, FireRate = 8, Multishot = 1, ShotType = "Hit-Scan",
      Trigger = "Auto", IncarnonCharges = 30 },
    { AttackIndex = 4, AttackParentIndex = 3, AttackName = "Form Burst", Damage = { Heat = 20 },
      CritChance = 0.3, CritMultiplier = 3, StatusChance = 0.2, FireRate = 8, Multishot = 1,
      ShotType = "AoE", Falloff = { StartRange = 0, EndRange = 2, Reduction = 0 } },
  },
}`;

describe('a wiki gun, as our weapon (ABA-155)', () => {
  it('maps its fields, its explosion and what sets it off', () => {
    const { gun } = gunFrom(LAUNCHER);
    expect(gun).toMatchObject({
      id: 'big-gun',
      source: 'https://wiki.warframe.com/w/Big_Gun',
      slot: 'primary',
      class: ['launcher'],
      ammo: { magazine: 5, reloadStyle: 'magazine', reloadTime: 2.5 },
      zoomLevels: [
        {
          zoom: 3,
          effects: [{ bucket: 'headshot.damage', value: 0.3, filter: { bodyPart: 'head' } }],
        },
      ],
    });
    expect(gun['ammo']).not.toHaveProperty('maxAmmo');
    expect(gun.attacks).toEqual([
      expect.objectContaining({
        id: 'normal',
        trigger: 'active',
        shotType: 'projectile',
        projectileSpeed: 20,
        forcedProcs: [{ status: 'knockback', count: 1 }],
        linkedAttacks: ['grenade-detonation'],
        flags: ['canHeadshot', 'canCrit'],
      }),
      expect.objectContaining({
        id: 'grenade-detonation',
        ammoCost: 0,
        aoe: { radius: 4, centerPct: 1, edgePct: 0.2 },
        flags: ['canCrit', 'isAoE'],
      }),
    ]);
    expect(gun.attacks[0]).not.toHaveProperty('punchThrough');
    expect(gun.attacks[1]).not.toHaveProperty('range');
  });

  it('notes what it has no rule for, rather than guess, and drops a stagger (ABA-289)', () => {
    const { gun, notes } = gunFrom(LAUNCHER);
    expect(notes).toEqual([
      'Zoom: "6x (+20% Reload Speed)"',
      'Normal Attack.ForcedProcs: "Frenzy"',
    ]);
    expect(gun.attacks[0]).toMatchObject({ forcedProcs: [{ status: 'knockback', count: 1 }] });
    const odd = LAUNCHER.replace('"Launcher"', '"Arch-Gun"').replace('"Active"', '"Twin Burst"');
    expect(gunFrom(odd).notes).toEqual(
      expect.arrayContaining(['Class: "Arch-Gun"', 'Normal Attack.Trigger: "Twin Burst"']),
    );
  });

  it('gives each attack its part of a trigger per firing mode, an explosion its parent’s (ABA-319)', () => {
    const split = LAUNCHER.replace('"Active"', '"Semi / Charge"');
    const { gun, notes } = gunFrom(split);
    // The detonation's index is 2, whose part is Charge: it has its parent's.
    expect(gun.attacks.map(({ trigger }) => trigger)).toEqual(['semi', 'semi']);
    expect(notes.filter((note) => note.includes('Trigger'))).toEqual([]);
    const unplaced = split.replace('Trigger = "Auto", IncarnonCharges', 'IncarnonCharges');
    expect(gunFrom(unplaced).notes).toContain('Incarnon.Incarnon Form.Trigger: "Semi / Charge"');
  });

  it('maps Auto-Burst and Mag Burst to bursts, a Mag Burst of the whole magazine (ABA-438)', () => {
    const shot =
      'Damage = { Impact = 10 }, CritChance = 0.1, CritMultiplier = 2, StatusChance = 0.1, FireRate = 2, Multishot = 1, AmmoCost = 1';
    const { gun, notes } = gunFrom(`{
      Name = "Burst Gun", Link = "Burst Gun", Slot = "Primary", Class = "Rifle", MaxRank = 30,
      Magazine = 6, Reload = 2, AmmoMax = 100, Trigger = "Auto-Burst / Mag Burst",
      Attacks = {
        { AttackIndex = 1, AttackName = "Normal Attack", ${shot}, ShotType = "Projectile",
          BurstCount = 2, BurstDelay = 0.08 },
        { AttackIndex = 2, AttackName = "Burst Shot", ${shot}, ShotType = "Projectile", BurstDelay = 0.12 },
        { AttackIndex = 3, AttackParentIndex = 1, AttackName = "Normal Attack AoE", ${shot},
          ShotType = "AoE", EffectDuration = 5, Falloff = { StartRange = 0, EndRange = 2, Reduction = 0 } },
        { AttackIndex = 4, AttackParentIndex = 3, AttackName = "Bomblet", ${shot},
          ShotType = "Projectile" },
      },
    }`);
    expect(notes.filter((note) => note.includes('Trigger'))).toEqual([]);
    expect(
      gun.attacks.map(({ trigger, burstCount, burstDelay }) => [trigger, burstCount, burstDelay]),
    ).toEqual([
      ['burst', 2, 0.08],
      ['burst', 'magazine', 0.12],
      // The explosion goes off with the burst that sets it off, and so do its bomblets (ABA-441).
      ['burst', 2, 0.08],
      ['burst', 2, 0.08],
    ]);
    // An explosion that lingers 5 s at 2 hits a second is 10 hits (ABA-466).
    expect(gun.attacks.map(({ repeats }) => repeats)).toEqual([
      undefined,
      undefined,
      { count: 10, every: 0.5 },
      undefined,
    ]);
  });

  it('maps Charged Auto to a charge, an explosion with its parent’s trigger and charge (ABA-438)', () => {
    const charged = LAUNCHER.replace('"Active"', '"Charged Auto"')
      .replace('ShotSpeed = 20,', 'ShotSpeed = 20, ChargeTime = 0.4,')
      .replace('Trigger = "Auto", IncarnonCharges', 'Trigger = "Semi", IncarnonCharges');
    const { gun } = gunFrom(charged);
    const timings = [...gun.attacks, ...formAttacksOf(gun)].map(
      ({ trigger, chargeTime }) => `${String(trigger)} ${String(chargeTime)}`,
    );
    expect(timings).toEqual(['charge 0.4', 'charge 0.4', 'semi undefined', 'semi undefined']);
  });

  it('maps a held hitscan attack to a beam, with its page’s ramp, and no held projectile (ABA-587)', () => {
    const held = (name: string, shotType: string) =>
      gunFrom(`{ Name = "${name}", Trigger = "Held", Attacks = {
        { AttackName = "Normal Attack", AmmoCost = 0.5, ShotType = "${shotType}" } } }`).gun
        .attacks[0];
    const beam = { rampStartPct: 0.2, rampTime: 0.6, decayDelay: 0.8, decayTime: 2 };
    const flags = ['canHeadshot', 'canCrit', 'mergeMultishotHits'];
    expect(held('Synapse', 'Hit-Scan')).toMatchObject({ shotType: 'continuous', beam, flags });
    expect(held('Synapse', 'Hit-Scan')).not.toHaveProperty('beam.unmultiplied');
    expect(held('Phage', 'Hit-Scan')).toHaveProperty('beam.rampStartPct', 0.7);
    expect(held('Phage', 'Hit-Scan')).toHaveProperty('beam.unmultiplied', 1);
    expect(held('Lizzie', 'Projectile')).not.toHaveProperty('beam');
  });

  it('maps its Incarnon form apart, charged on weak point hits (ABA-157)', () => {
    const { gun } = gunFrom(LAUNCHER);
    expect(gun.attacks.map(({ id }) => id)).toEqual(['normal', 'grenade-detonation']);
    expect(gun).toMatchObject({
      incarnon: {
        attacks: [
          { id: 'incarnon-form', trigger: 'auto', ammoCost: 1, linkedAttacks: ['form-burst'] },
          { id: 'form-burst', shotType: 'aoe', ammoCost: 0 },
        ],
        charge: { source: 'weakPointHit', perHit: 3, max: 30 },
        evolutions: [],
      },
    });
    const torid = gunFrom(LAUNCHER.replace('Name = "Big Gun"', 'Name = "Torid"')).gun;
    expect(torid).toMatchObject({ incarnon: { charge: { source: 'directHit' } } });
  });

  it('waits after a charge as the Fire Rate page says: a bow reloads, but not in its form (ABA-278)', () => {
    const charged = LAUNCHER.replace('"Active"', '"Charge"')
      .replace('ShotSpeed = 20,', 'ShotSpeed = 0, ChargeTime = 0.5,')
      .replace('Trigger = "Auto",', 'Trigger = "Auto-Charge", ChargeTime = 1,');
    const afterCharges = (lua: string) => {
      const { gun } = gunFrom(lua);
      return [...gun.attacks, ...formAttacksOf(gun)].map((attack) => attack['afterCharge']);
    };
    expect(afterCharges(charged)).toEqual(Array(4).fill('fireDelay'));
    const bow = charged.replace('"Launcher"', '"Bow"');
    expect(afterCharges(bow)).toEqual(['reload', 'reload', 'fireDelay', 'fireDelay']);
    const lanka = charged.replace('Name = "Big Gun"', 'Name = "Lanka"');
    expect(afterCharges(lanka)).toEqual(Array(4).fill('none'));
    expect(gunFrom(charged).gun.attacks[0]).not.toHaveProperty('projectileSpeed');
  });

  it('reads a battery and a sniper combo, and doubles a bow’s fire rate bonuses', () => {
    const battery = LAUNCHER.replace(
      'Reload = 2.5,',
      'Reload = 2.5, ReloadStyle = "Regenerate", ReloadRate = 10, ReloadDelay = 1, SniperComboMin = 5, SniperComboReset = 2,',
    ).replace('"Launcher"', '"Bow"');
    const { gun } = gunFrom(battery);
    expect(gun['ammo']).toEqual({
      magazine: 5,
      reloadStyle: 'battery',
      regenRate: 10,
      regenDelay: 1,
    });
    expect(gun).toMatchObject({ fireRateBonusScale: 2, sniperCombo: { minHits: 5, reset: 2 } });
  });

  it('gives an exalted gun the class whose mods it takes, strength, and no magazine where it has none (ABA-435)', () => {
    const exalted = (name: string) =>
      LAUNCHER.replace('Name = "Big Gun"', `Name = "${name}"`).replace(
        '"Launcher"',
        '"Exalted Weapon"',
      );
    const charged = exalted('Artemis Bow')
      .replace('"Active"', '"Charge"')
      .replace('ShotSpeed = 20,', 'ChargeTime = 1,');
    const { gun: bow } = gunFrom(charged);
    expect(bow).toMatchObject({
      class: ['bow'],
      scalesWithAbilityStrength: true,
      fireRateBonusScale: 2,
    });
    expect(bow.attacks[0]).toMatchObject({ afterCharge: 'reload' });
    const glory = gunFrom(
      exalted('Glory').replace('Magazine = 5,', 'Magazine = 0,').replace('AmmoCost = 1,', ''),
    );
    expect(glory.gun).toMatchObject({ class: ['pistol'] });
    expect(glory.gun).not.toHaveProperty('ammo');
    expect(glory.gun.attacks.map((attack) => attack['ammoCost'])).toEqual([0, 0]);
    expect(glory.notes.filter((note) => note.includes('AmmoCost'))).toEqual([]);
    const unknown = gunFrom(exalted('Unknown')).notes;
    expect(unknown).toContainEqual(expect.stringMatching(/^Class: .*Unknown/));
  });

  it('reads an empty tag as none, and any other it can’t read as a note (ABA-464)', () => {
    const tagged = (tags: string) =>
      gunFrom(LAUNCHER.replace('MaxRank = 30,', `MaxRank = 30, CompatibilityTags = ${tags},`));
    const onTags = ({ notes }: { notes: readonly string[] }) =>
      notes.filter((note) => note.startsWith('CompatibilityTags'));
    const empty = tagged('{ "" }');
    expect(empty.gun).not.toHaveProperty('compatTags');
    expect(onTags(empty)).toEqual([]);
    const vectis = tagged('{ "Vectis", "SEMI_AUTO" }');
    expect(vectis.gun).toMatchObject({ compatTags: ['SEMI_AUTO'] });
    expect(onTags(vectis)).toEqual(['CompatibilityTags: "Vectis"']);
  });

  it('gives no reserve where the wiki gives none, and a battery its delay from empty', () => {
    const battery = LAUNCHER.replace('AmmoMax = math.huge', 'AmmoMax = 0').replace(
      'Reload = 2.5,',
      'Reload = 2.5, ReloadStyle = "Regenerate", ReloadRate = 10, ReloadDelay = 0.2, ReloadDelayEmpty = 2,',
    );
    expect(gunFrom(battery).gun['ammo']).toEqual({
      magazine: 5,
      reloadStyle: 'battery',
      regenRate: 10,
      regenDelay: 2,
    });
  });
});
