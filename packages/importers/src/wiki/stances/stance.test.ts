import { describe, expect, it } from 'vitest';

import type { StanceOverride } from './importStances';
import { importStances } from './importStances';

const RAPIER = `
  Neutral = {
    Attacks = {
      { Dmg = { 50 }, Hits = { 2 } },
      { Dmg = { 300, 100 }, Hits = { 1, 1 }, Procs = { "Knockdown", "" }, Types = { "", "Slam" } },
    },
    Image = "RapierComboNeutral.gif",
    Name = "",
  },
  ["Forward Block"] = {
    Attacks = {
      { Dmg = { 200 }, Hits = { 3 }, SlashMultiplier = { 1.25 }, ImpactMultiplier = { 1.1 },
        StatusMultiplier = { 2 }, Procs = { { "Bleed", "Knockback" } }, Types = { "360" } },
    },
    Duration = 2.5,
    Name = "Lunge",
  },
  Heavy = { Attacks = { { Dmg = { 600 }, Hits = { 1 } } } },
  StanceName = "Rapier",
  StancelessStance = true,
  WeaponType = "Rapier",
`;

const imported = (entry: string, overrides: readonly StanceOverride[] = []) =>
  importStances({
    source: `return { Rapier = { ${entry} } }`,
    overrides,
    gameVersion: '45',
  });

describe('a class’s combos without a stance, from the wiki’s Module:Stances/data (ABA-332)', () => {
  it('maps each input’s combo, a hit for each Dmg, and leaves the weapon’s own attacks out', () => {
    const { stances, notes } = imported(RAPIER);
    expect(notes).toEqual([]);
    expect(stances).toEqual([
      {
        id: 'stanceless-rapier',
        name: 'Rapier (no stance)',
        source: 'https://wiki.warframe.com/w/Module:Stances/data',
        gameVersion: '45',
        class: 'rapier',
        stanceless: true,
        combos: [
          {
            input: 'neutral',
            swings: [
              { hits: [{ multiplier: 0.5, count: 2 }] },
              {
                hits: [
                  { multiplier: 3, count: 1, forcedProcs: [{ status: 'knockdown', count: 1 }] },
                  { multiplier: 1, count: 1, kind: 'slam' },
                ],
              },
            ],
          },
          {
            input: 'forward-block',
            name: 'Lunge',
            duration: 2.5,
            swings: [
              {
                hits: [
                  {
                    multiplier: 2,
                    count: 3,
                    physical: { impact: 1.1, slash: 1.25 },
                    statusMultiplier: 2,
                    forcedProcs: [
                      { status: 'bleed', count: 1 },
                      { status: 'knockback', count: 1 },
                    ],
                    kind: 'spin',
                  },
                ],
              },
            ],
          },
        ],
      },
    ]);
  });

  it('notes a word, a key or a list it has no rule for, and the class the schema refuses', () => {
    const { notes } = imported(`
      Neutral = { Attacks = { { Dmg = { 100, 100 }, Hits = { 1 }, Procs = { "Impair", "" },
        Types = { "Flip", "" }, Shape = "Heavy", Note = "*" } } },
      Note = "*", StancelessStance = true, WeaponType = "Bayonet Saw",
    `);
    expect(notes.map(({ field, value }) => `${field} ${value}`)).toEqual([
      'Note "*"',
      'Neutral.Attacks.1.Shape "Heavy"',
      'Neutral.Attacks.1.Types "Flip"',
      'Neutral.Attacks.1.Procs "Impair"',
      'schema.class "\\"bayonet-saw\\" is not a stance class (schema/weaponClass.ts)"',
      'schema.combos.0.swings.0.hits.1.count "Invalid input: expected number, received undefined"',
    ]);
  });

  it('lays an override over each combo’s swings in order, and adds one past the last', () => {
    const { stances, notes } = imported(RAPIER, [
      {
        stance: 'stanceless-rapier',
        reason: 'a test',
        combos: ['neutral', 'block'],
        swings: [
          { seconds: 0.3 },
          { seconds: 0.4 },
          { hits: [{ multiplier: 1, count: 1 }], seconds: 0.5 },
        ],
      },
    ]);
    expect(stances[0]?.combos[0]?.swings).toEqual([
      { hits: [{ multiplier: 0.5, count: 2 }], seconds: 0.3 },
      { hits: expect.any(Array) as unknown, seconds: 0.4 },
      { hits: [{ multiplier: 1, count: 1 }], seconds: 0.5 },
    ]);
    expect(notes).toEqual([
      { weapon: 'Rapier (no stance)', field: 'override', value: '["block"]' },
    ]);
  });
});

const named = (entry: string, overrides: readonly StanceOverride[] = []) =>
  importStances({
    source: `return { ["Vulpine Mask"] = { ${entry} }, __Legend = { Damage = {} } }`,
    overrides,
    gameVersion: '45',
  });

describe('a named stance, from the wiki’s Module:Stances/data (ABA-376)', () => {
  const MASK = `
    Neutral = { Attacks = {
      { Dmg = { 300, 100 }, Hits = { 1, 1 }, Procs = { "Stagger" }, Types = { "Thrust" },
        SlashMultiplier = { 2, 1, 1 }, StatusMultiplier = { 1 } },
      { Dmg = { 200 }, Hits = { 1 }, Procs = { "Puncture" }, Note = "*" },
    }, Duration = 1.5, Name = "Fox Trot" },
    StanceName = "Vulpine Mask", WeaponType = "Rapier",
  `;

  it('maps it by its own id and page, reading each list by hit as the wiki’s module does', () => {
    const { stances, notes } = named(MASK);
    expect(notes).toEqual([]);
    expect(stances).toEqual([
      {
        id: 'vulpine-mask',
        name: 'Vulpine Mask',
        source: 'https://wiki.warframe.com/w/Vulpine_Mask',
        gameVersion: '45',
        class: 'rapier',
        combos: [
          {
            input: 'neutral',
            name: 'Fox Trot',
            duration: 1.5,
            swings: [
              {
                hits: [
                  { multiplier: 3, count: 1, physical: { slash: 2 }, kind: 'thrust' },
                  { multiplier: 1, count: 1 },
                ],
              },
              {
                hits: [
                  { multiplier: 2, count: 1, forcedProcs: [{ status: 'weakened', count: 1 }] },
                ],
              },
            ],
          },
        ],
      },
    ]);
  });

  it('notes a Conclave stance, so it isn’t written', () => {
    const { notes } = named(`${MASK} ConclaveOnly = true,`);
    expect(notes.map(({ weapon, field }) => `${weapon}: ${field}`)).toEqual([
      'Vulpine Mask: ConclaveOnly',
    ]);
  });

  it('ties a weapon’s own combos to it, and names their hits’ attack by override (ABA-448)', () => {
    const own = MASK.replace(
      'Procs = { "Puncture" }',
      'Procs = { "Tesla Chain" }, Types = { "Slam" }',
    );
    const reason = 'a test';
    const override = { stance: 'vulpine-mask', reason, kind: 'slam' as const, attack: 'shockwave' };
    const { stances, notes } = named(`${own} UniqueToWeapon = true,`, [override]);
    expect(notes).toEqual([]);
    expect(stances[0]?.weapon).toBe('vulpine-mask');
    expect(stances[0]?.combos[0]?.swings[1]?.hits).toEqual([
      {
        multiplier: 2,
        count: 1,
        forcedProcs: [{ status: 'tesla-chain', count: 1 }],
        kind: 'slam',
        attack: 'shockwave',
      },
    ]);
    expect(stances[0]?.combos[0]?.swings[0]?.hits[0]).not.toHaveProperty('attack');
  });

  it('takes the class an override gives it', () => {
    const { stances } = named(MASK, [{ stance: 'vulpine-mask', reason: 'a test', class: 'sword' }]);
    expect(stances[0]?.class).toBe('sword');
  });
});
