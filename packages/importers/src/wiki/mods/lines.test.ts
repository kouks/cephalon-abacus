import { describe, expect, it } from 'vitest';

import type { Note } from '../read';
import { notesFor } from '../read';

import { ARCANE_DECAY } from './conditions';
import { readDescription } from './lines';

const read = (description: string, decay = undefined as typeof ARCANE_DECAY | undefined) => {
  const notes: Note[] = [];
  const { effects, locks, slots } = readDescription(description, notesFor('Mod', notes), decay);
  return { effects, locks, slots, notes: notes.map(({ value }) => JSON.parse(value) as string) };
};

describe('a mod’s description, as effects (ABA-159)', () => {
  it('reads shares, elements, physical types, factions and amounts', () => {
    const description = [
      '+165% Damage',
      '+90% <DT_FIRE_COLOR>Heat',
      '+120% <DT_SLASH_COLOR>Slash',
      'x1.55 Damage to Grineer',
      '+2.2 Punch Through',
      '+8m Beam Range',
      '-50% Combo Duration',
    ].join('\r\n');
    expect(read(description).effects).toEqual([
      { bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 1.65 },
      { bucket: 'damage.element.heat', op: 'STACKING_MULTIPLY', value: 0.9 },
      { bucket: 'damage.ips.slash', op: 'STACKING_MULTIPLY', value: 1.2 },
      { bucket: 'damage.faction.grineer', op: 'STACKING_MULTIPLY', value: 0.55 },
      { bucket: 'punchThrough', op: 'ADD', value: 2.2 },
      { bucket: 'range', op: 'ADD', value: 8 },
      { bucket: 'combo.duration', op: 'STACKING_MULTIPLY', value: -0.5 },
    ]);
  });

  it('reads a header’s trigger, aiming, seconds and stacks into a condition', () => {
    const description =
      'On Weak Point Hit:\r\n+120% Critical Chance when Aiming for 12s\r\nOn Kill:\r\n' +
      '+40% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x.';
    expect(read(description).effects).toEqual([
      {
        bucket: 'crit.chance',
        op: 'STACKING_MULTIPLY',
        value: 1.2,
        condition: {
          trigger: 'onWeakPointHit',
          requires: ['whileAiming'],
          target: 'self',
          stacks: { max: 1, perTrigger: 1, decay: 'one', duration: 12 },
        },
      },
      {
        bucket: 'damage.conditionOverload',
        op: 'STACKING_MULTIPLY',
        value: { value: 0.4, times: ['statusType'] },
        condition: {
          trigger: 'onKill',
          target: 'self',
          stacks: { max: 2, perTrigger: 1, decay: 'stepped', duration: 20 },
        },
      },
    ]);
  });

  it('scales with the combo, and aims with no header', () => {
    const { effects } = read('+40% Critical Chance stacks with Combo Multiplier\n+30% Zoom');
    expect(effects).toEqual([
      {
        bucket: 'crit.chanceCombo',
        op: 'STACKING_MULTIPLY',
        value: { value: 0.4, times: ['comboTier'] },
      },
    ]);
    expect(read('+50% Fire Rate when Aiming').effects[0]).toMatchObject({
      condition: { trigger: 'whileAiming', target: 'self' },
    });
  });

  it('reads a `While` header as an `On` one, and what the player does (ABA-305)', () => {
    expect(read('While Overshields Active: +300% Critical Chance').effects).toEqual([
      {
        bucket: 'crit.chance',
        op: 'STACKING_MULTIPLY',
        value: 3,
        condition: { trigger: 'whileOvershields', target: 'self' },
      },
    ]);
    expect(read('On Ability Cast:\r\n+240% Reload Speed for 5s').effects[0]).toMatchObject({
      condition: { trigger: 'onAbilityCast' },
    });
  });

  it('reads what an aura gives the squad, for the weapons its words name (ABA-239)', () => {
    const description = [
      'Squad receives +27% Rifle Damage',
      'Squad receives +75% Weak Point Critical Chance',
      'Squad begins the mission with +24 Initial Combo',
    ].join('\r\n');
    const { effects, notes } = read(description);
    expect(effects).toEqual([
      {
        bucket: 'damage.base',
        op: 'STACKING_MULTIPLY',
        value: 0.27,
        filter: { attackTags: ['primary'], exceptTags: ['shotgun'] },
      },
      { bucket: 'crit.chanceWeakPoint', op: 'STACKING_MULTIPLY', value: 0.75 },
      { bucket: 'combo.initial', op: 'ADD', value: 24 },
    ]);
    expect(notes).toEqual([]);
    const ammo = 'Squad receives +150% Rifle Ammo Recovery';
    expect(read(ammo).notes).toEqual([ammo]);
    // Elemental Focus, Update 45, with a capital.
    expect(read('Squad Receives +12% Status Chance').effects).toEqual([
      { bucket: 'status.chance', op: 'STACKING_MULTIPLY', value: 0.12 },
    ]);
  });

  it('reads what an aura takes off the enemy: armor, and shield capacity (ABA-363)', () => {
    const { effects, notes } = read('Enemies lose -18% Armor\r\nEnemies lose -18% Shield Capacity');
    expect(effects).toEqual([
      { bucket: 'enemy.armor', op: 'STACKING_MULTIPLY', value: -0.18 },
      { bucket: 'enemy.shield-capacity', op: 'STACKING_MULTIPLY', value: -0.18 },
    ]);
    expect(notes).toEqual([]);
  });

  it('locks a stat, and drops what the engine doesn’t model without a note', () => {
    const description =
      '+350% Weak Point Critical Chance. Multishot cannot be modified.\n-55% Accuracy\n' +
      'Improves the Blast Radius of weapons with Radial Attacks.';
    const { effects, locks, notes } = read(description);
    expect(effects).toHaveLength(1);
    expect(locks).toEqual(['multishot']);
    expect(notes).toEqual([]);
  });

  it('notes a phrase or a header with no rule, and leaves the header’s lines out', () => {
    const description =
      '+30% Holster Speed\n+20% Reload Speed for 4s\nOn Bullet Jump:\n+50% Damage for 5s\n\n' +
      'On Puncture: +3 Cold';
    const { effects, notes } = read(description);
    expect(effects).toEqual([]);
    expect(notes).toEqual([
      '+30% Holster Speed',
      '+20% Reload Speed for 4s',
      'On Bullet Jump:',
      'On Puncture: +3 Cold',
    ]);
  });
});

describe('an arcane’s description, as effects (ABA-160)', () => {
  it('reads a chance, a target and stacks that renew together', () => {
    const { effects, slots } = read(
      'On Critical Hit:\r\n30% chance for +90% Fire Rate to Primary Weapons (Excludes Shotguns) for 9s',
      ARCANE_DECAY,
    );
    expect(effects).toEqual([
      {
        bucket: 'fireRate',
        op: 'STACKING_MULTIPLY',
        value: 0.9,
        condition: {
          trigger: 'onCrit',
          target: 'self',
          stacks: { max: 1, perTrigger: 1, decay: 'all', duration: 9, chance: 0.3 },
        },
        filter: { attackTags: ['primary'], exceptTags: ['shotgun'] },
      },
    ]);
    expect(slots).toEqual(['primary']);
  });

  it('reads a status header, and two stats joined by "and" under one condition', () => {
    const { effects } = read(
      'On <DT_FREEZE_COLOR>Cold Status Effect:\n+3% Critical Damage and +2.25% Multishot for 12s. Stacks up to 40x.',
      ARCANE_DECAY,
    );
    const condition = {
      trigger: 'onStatus:cold',
      target: 'self',
      stacks: { max: 40, perTrigger: 1, decay: 'all', duration: 12 },
    };
    expect(effects).toEqual([
      { bucket: 'crit.damage', op: 'STACKING_MULTIPLY', value: 0.03, condition },
      { bucket: 'multishot', op: 'STACKING_MULTIPLY', value: 0.0225, condition },
    ]);
  });

  it('reads a share of beam range, for beams alone: Galvanized Acceleration fits any shotgun (ABA-496)', () => {
    expect(read('+30% Projectile Speed and +30% Beam Range').effects).toEqual([
      { bucket: 'projectileSpeed', op: 'STACKING_MULTIPLY', value: 0.3 },
      {
        bucket: 'range',
        op: 'STACKING_MULTIPLY',
        value: 0.3,
        filter: { attackTags: ['BEAM'] },
      },
    ]);
  });

  it('reads a header on the line of its sentence', () => {
    const { effects } = read('On Weak Point Hit: +300% Damage for 18s on Secondary Weapon');
    expect(effects[0]).toMatchObject({
      condition: { trigger: 'onWeakPointHit' },
      filter: { attackTags: ['secondary'] },
    });
  });
});
