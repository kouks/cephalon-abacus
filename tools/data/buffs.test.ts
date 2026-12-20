import { describe, expect, it } from 'vitest';

import type { SpawnInstance } from '#data/schema/effect.ts';
import type { Module } from '#data/schema/module.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { collectEffects } from '#engine/build/collectEffects.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const spawning = [...library.modules.values()].filter(({ spawns = [] }) => spawns.length > 0);

const percent = (share: number) => `${String(Number((share * 100).toFixed(4)))}%`;

/** When it comes: on a share of crits or of hits, of the attacks its filter lets in. */
const whenOf = ({
  onCrit,
  chance,
  filter,
}: Pick<SpawnInstance, 'onCrit' | 'chance' | 'filter'>) => [
  ...(onCrit === undefined ? [] : [`on ${percent(onCrit)} of crits`]),
  ...(chance === undefined ? [] : [`on ${percent(chance)} of hits`]),
  ...(filter?.attackTags === undefined ? [] : [`of ${filter.attackTags.join(' ')}`]),
  ...(filter?.exceptTags === undefined ? [] : [`not of ${filter.exceptTags.join(' ')}`]),
];

const describeBuff = ({ name, rank, compat, spawns = [] }: Module) =>
  [
    `${name} r${rank?.max ?? '-'}`,
    compat.slots.join(' '),
    ...spawns.map(
      ({
        pct,
        flat,
        damageType,
        procRule,
        doubledFor = [],
        clearedByReload,
        notOnBatteries,
        offDetonations,
        scalesWithAbilityStrength,
        ...when
      }) =>
        [
          `extra hit of ${flat === undefined ? `${Number((pct * 100).toFixed(4))}%` : `${String(flat)} flat`} as ${damageType}, procs ${procRule}`,
          ...whenOf(when),
          ...doubledFor.map((each) => `doubled for ${each}`),
          ...(clearedByReload === true ? ['cleared by a reload'] : []),
          ...(notOnBatteries === true ? ['not on batteries'] : []),
          ...(offDetonations === true ? ['off Blast detonations too'] : []),
          ...(scalesWithAbilityStrength === true ? ['× ability strength'] : []),
        ].join(', '),
    ),
  ].join(' | ');

describe('the seed modules that make extra hits (BIBLE §13)', () => {
  it('make the extra hits of the wiki’s Extra Hit page', () => {
    expect(spawning.map(describeBuff)).toMatchInlineSnapshot(`
      [
        "Melee Duplicate r5 | melee | extra hit of 100% as weapon, procs statusChance, on 100% of crits",
        "Cascadia Empowered r5 | secondary | extra hit of 750 flat as proc, procs never",
        "Toxic Lash r3 | primary secondary melee archgun | extra hit of 30% as toxin, procs always, doubled for melee, × ability strength",
        "Xata's Whisper r3 | primary secondary melee archgun | extra hit of 26% as void, procs statusChance, off Blast detonations too, × ability strength",
        "Resupply r3 | primary secondary | extra hit of 25% as chosen, procs always, doubled for sniper, cleared by a reload, not on batteries, × ability strength",
        "Gastroparesis (5 enemies eaten) r- | primary secondary | extra hit of 75% as gas, procs always, not of incarnon",
        "Entropy Spike r3 | secondary | extra hit of 250 flat as blast, procs never, on 20% of hits, of projectile",
        "Concealed Explosives r3 | secondary | extra hit of 250 flat as blast, procs never, on 80% of hits, of projectile, not of linked",
        "Thunderbolt r3 | primary | extra hit of 250 flat as blast, procs never, on 30% of hits, of projectile, not of linked",
      ]
    `);
  });
});

describe('extra hits and ability strength (BIBLE §13, ABA-123)', () => {
  /** Toxic Lash's share on a rifle, cast at the build's strength or its own. */
  const lashAt = (build: object, own: object = {}) => {
    const parsed = scenarioSchema.parse({
      ...scenario,
      build: {
        ...scenario.build,
        weaponId: 'braton',
        modules: [{ moduleId: 'toxic-lash', ...own }],
        ...build,
      },
    });
    return collectEffects(parsed, library).spawns.map(({ pct }) => pct);
  };

  it('scale with the caster’s strength: the build’s, or the module’s own', () => {
    expect(lashAt({})).toEqual([0.3]);
    expect(lashAt({ abilityStrength: 1.5 })).toEqual([expect.closeTo(0.45, 12)]);
    expect(lashAt({ abilityStrength: 1.5 }, { abilityStrength: 2 })).toEqual([0.6]);
  });
});
