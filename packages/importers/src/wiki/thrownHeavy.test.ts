import { describe, expect, it } from 'vitest';

import { luaModule } from './lua';
import type { LuaTable } from './lua';
import { meleeOf } from './melee';
import type { Note } from './read';
import { notesFor } from './read';

/** A melee weapon of this class with these attacks after its normal attack. */
const melee = (weaponClass: string, extra: string) => {
  const notes: Note[] = [];
  const lua = `return { Name = "Thrower", Class = "${weaponClass}", MaxRank = 30, MeleeRange = 2,
    ComboDur = 5, FollowThrough = 0.7, WindUp = 0.5, HeavyAttack = 900, SlideAttack = 300,
    Attacks = { { AttackIndex = 1, AttackName = "Normal Attack", Damage = { Slash = 100 },
      CritChance = 0.1, CritMultiplier = 2, StatusChance = 0.2, FireRate = 1 }, ${extra} } }`;
  const weapon = meleeOf(luaModule(lua) as LuaTable, {
    notes: notesFor('Melee', notes),
    gameVersion: '44.1.4.1',
    procs: new Map([['slash', 'bleed']]),
  });
  const attacks = weapon.attacks as readonly Record<string, unknown>[];
  const byId = new Map(attacks.map((attack) => [attack['id'], attack]));
  return { weapon, byId, notes: notes.map(({ field, value }) => `${field}: ${value}`) };
};

const shot = (index: number, name: string, rest = '') =>
  `{ AttackIndex = ${String(index)}, AttackName = "${name}", Damage = { Slash = 190 },
    CritChance = 0.3, CritMultiplier = 2, StatusChance = 0.01, FireRate = 2, ChargeTime = 0.49,
    ShotType = "Projectile", ShotSpeed = 46, Range = 35, ${rest} }`;

describe('a heavy attack that throws or shoots (ABA-471)', () => {
  it('is the wiki’s attack for each heavy attack, wound up and × the combo', () => {
    const daggers = [
      shot(2, 'First Heavy Attack - Ethereal Daggers', 'Multishot = 12, PunchThrough = 2'),
      shot(3, 'Second Heavy Attack - Ethereal Daggers', 'Multishot = 6'),
      `{ AttackIndex = 4, AttackName = "Slam Attack", AttackParentIndex = 3, Damage = { Impact = 300 },
        CritChance = 0.1, CritMultiplier = 2, StatusChance = 0.2, FireRate = 1, ShotType = "AoE",
        Falloff = { StartRange = 0, EndRange = 5, Reduction = 0.5 } }`,
    ].join(', ');
    const { byId, notes } = melee('Warfan', daggers);
    expect([...byId.keys()]).toEqual(['normal', 'heavy', 'second-heavy', 'slide', 'slam']);
    expect(byId.get('heavy')).toMatchObject({
      name: 'Heavy Attack',
      damage: { slash: 190 },
      shotType: 'projectile',
      multishot: 12,
      punchThrough: 2,
      range: 35,
      trigger: 'charge',
      chargeTime: 0.5,
      flags: ['canHeadshot', 'canCrit', 'heavy'],
    });
    expect(byId.get('second-heavy')).toMatchObject({ name: 'Second Heavy Attack', multishot: 6 });
    // The data gives the slam the second throw as its parent; it stays the slam.
    expect(byId.get('slam')).toMatchObject({ shotType: 'aoe', comboPoints: 2 });
    expect(notes).toEqual([]);
  });

  it('sets off its explosion, and is every heavy attack where it is the one (Edun)', () => {
    const explosion = `{ AttackIndex = 3, AttackName = "Polearm Explosion", AttackParentIndex = 2,
      Damage = { Blast = 400 }, CritChance = 0.3, CritMultiplier = 2.6, StatusChance = 0.2,
      FireRate = 1, ShotType = "AoE", Falloff = { StartRange = 0, EndRange = 4, Reduction = 0.3 } }`;
    const { weapon, byId } = melee('Polearm', `${shot(2, 'Polearm Throw')}, ${explosion}`);
    expect(byId.get('heavy')).toMatchObject({ linkedAttacks: ['polearm-explosion'] });
    expect(byId.get('polearm-explosion')).toMatchObject({
      shotType: 'aoe',
      aoe: { radius: 4 },
      flags: ['isAoE', 'canCrit', 'heavy'],
    });
    expect(byId.has('second-heavy')).toBe(false);
    expect(weapon['melee']).not.toHaveProperty('secondHeavy');
  });

  it('leaves out one that waits for the engine, saying why, and the heavy attack swings', () => {
    const { byId, notes } = melee('Scythe', shot(2, 'Energy Disk'));
    expect(byId.get('heavy')).toMatchObject({ shotType: 'hitscan', damage: { slash: 900 } });
    expect(notes).toContain(
      `leftOut.Energy Disk.Attacks: "melee damage mods don't reach it (ABA-479)"`,
    );
  });
});
