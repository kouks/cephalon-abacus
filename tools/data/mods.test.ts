import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { findBucket } from '#data/load/findBucket.ts';
import type { Effect } from '#data/schema/effect.ts';
import type { Module } from '#data/schema/module.ts';
import type { ModuleInstance } from '#data/schema/scenario.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { collectEffects } from '#engine/build/collectEffects.ts';

import { realAttack, realLibrary as library } from './realAttack.ts';
import { SEED_MODS } from './seedModules.ts';

/** Arcanes, buffs, debuffs and mission modifiers have tests of their own. */
const OTHERS = new Set(['arcane', 'buff', 'enemyDebuff', 'mission']);
const mods = [...library.modules.values()].filter(({ kind }) => !OTHERS.has(kind));
const seeds = SEED_MODS.map((id) => must(library.modules.get(id), `No seed mod "${id}"`));

const describeEffect = ({ bucket, op, value }: Effect) => {
  if (typeof value === 'object') return `${bucket} ${JSON.stringify(value)}`;
  return op === 'ADD' ? `${bucket} +${value}` : `${bucket} ${Number((value * 100).toFixed(4))}%`;
};

const fitsOn = ({ slots, classes, tags = [] }: Module['compat']) =>
  `${slots.join(' ')}: ${[classes?.[0] ?? 'any', ...tags].join(' ')}`;

const describeMod = ({ name, rank, compat, effects, exclusiveGroup, set, locks = [] }: Module) =>
  [
    `${name} r${rank?.max ?? '-'}`,
    fitsOn(compat),
    effects.map(describeEffect).join(', '),
    ...(exclusiveGroup === undefined ? [] : [`group ${exclusiveGroup}`]),
    ...(set === undefined ? [] : [`set ${set}`]),
    ...locks.map((bucket) => `locks ${bucket}`),
  ].join(' | ');

describe('the seed mods', () => {
  it('have the max-rank stats of the game', () => {
    expect(seeds.map(describeMod)).toMatchInlineSnapshot(`
      [
        "Corrosive Projection r5 | primary secondary melee archgun archmelee companion exalted amp railjack: any | enemy.armor -18%",
        "Blood Rush r10 | melee: any | crit.chanceCombo {"value":0.4,"times":["comboTier"]}",
        "Weeping Wounds r5 | melee: any | status.chanceCombo {"value":0.4,"times":["comboTier"]}",
        "Corrupt Charge r3 | melee: any | combo.initial +30, combo.duration -50%",
        "Condition Overload r5 | melee: any | damage.conditionOverload {"value":0.7998,"times":["statusType"]}",
        "Gladiator Might r5 | melee: any | crit.damage 60% | set gladiator",
        "Gladiator Rush r5 | melee: any | combo.duration +6 | set gladiator",
        "Gladiator Vice r5 | melee: any | fireRate 30% | set gladiator",
        "Hornet Strike r10 | secondary: pistol | damage.base 220% | group hornet-strike",
        "Barrel Diffusion r5 | secondary: pistol | multishot 120% | group barrel-diffusion",
        "Lethal Torrent r5 | secondary: pistol | fireRate 60%, multishot 60%",
        "Pistol Gambit r5 | secondary: pistol | crit.chance 120% | group pistol-gambit",
        "Primed Pistol Gambit r10 | secondary: pistol | crit.chance 187% | group pistol-gambit",
        "Target Cracker r5 | secondary: pistol | crit.damage 60% | group target-cracker",
        "Primed Target Cracker r10 | secondary: pistol | crit.damage 110% | group target-cracker",
        "Sure Shot r5 | secondary: pistol | status.chance 90% | group sure-shot",
        "Galvanized Shot r10 | secondary: pistol | status.chance 80%, damage.conditionOverload {"value":0.4,"times":["statusType"]} | group sure-shot",
        "Perpetual Agony r5 | secondary: pistol | status.duration 90%",
        "Heated Charge r5 | secondary: pistol | damage.element.heat 90% | group heated-charge",
        "Primed Heated Charge r10 | secondary: pistol | damage.element.heat 165% | group heated-charge",
        "Deep Freeze r5 | secondary: pistol | damage.element.cold 90%",
        "Convulsion r5 | secondary: pistol | damage.element.electricity 90% | group convulsion",
        "Primed Convulsion r10 | secondary: pistol | damage.element.electricity 165% | group convulsion",
        "Pathogen Rounds r5 | secondary: pistol | damage.element.toxin 90%",
        "Magnetic Might r3 | secondary: pistol | damage.element.magnetic 60%, crit.damage 40%",
        "Concussion Rounds r5 | secondary: pistol | damage.ips.impact 90%",
        "No Return r5 | secondary: pistol | damage.ips.puncture 90%",
        "Razor Shot r5 | secondary: pistol | damage.ips.slash 90%",
        "Gunslinger r5 | secondary: pistol | fireRate 72% | group gunslinger",
        "Expel Grineer r5 | secondary: pistol | damage.faction.grineer 30% | group expel-grineer",
        "Primed Expel Grineer r10 | secondary: pistol | damage.faction.grineer 55% | group expel-grineer",
        "Pistol Acuity r10 | secondary: pistol | weakPoint.damage +3.498, crit.chanceWeakPoint 349.8% | locks multishot",
        "Ruinous Extension r3 | secondary: any BEAM | range +8",
        "Fulmination r3 | secondary: pistol | aoeRadius 24% | group fulmination",
        "Primed Fulmination r10 | secondary: pistol | aoeRadius 44% | group fulmination",
        "Vigilante Armaments r5 | primary: any | multishot 60% | set vigilante",
        "Vigilante Fervor r5 | primary: any | fireRate 45% | set vigilante",
        "Vigilante Offense r5 | primary: any | punchThrough +1.5 | set vigilante",
        "Vigilante Supplies r5 | primary: any |  | set vigilante",
        "Sinister Reach r3 | primary: any BEAM | range +12",
        "Serration r10 | primary: rifle | damage.base 165% | group serration",
        "Amalgam Serration r10 | primary: rifle | damage.base 155.1% | group serration",
        "Heavy Caliber r10 | primary: rifle | damage.base 165%",
        "Split Chamber r5 | primary: rifle | multishot 90% | group split-chamber",
        "Point Strike r5 | primary: rifle | crit.chance 150% | group point-strike",
        "Critical Delay r5 | primary: rifle | crit.chance 200%, fireRate -19.98% | group point-strike",
        "Galvanized Scope r10 | primary: rifle | crit.chance 120.01%, crit.chance 40% | group argon-scope",
        "Vital Sense r5 | primary: rifle | crit.damage 120%",
        "Rifle Aptitude r5 | primary: rifle | status.chance 90% | group rifle-aptitude",
        "Galvanized Aptitude r10 | primary: rifle | status.chance 80%, damage.conditionOverload {"value":0.4,"times":["statusType"]} | group rifle-aptitude",
        "Continuous Misery r3 | primary: rifle | status.duration 100%",
        "Hellfire r5 | primary: rifle | damage.element.heat 90%",
        "Cryo Rounds r5 | primary: rifle | damage.element.cold 90% | group cryo-rounds",
        "Primed Cryo Rounds r10 | primary: rifle | damage.element.cold 165% | group cryo-rounds",
        "Stormbringer r5 | primary: rifle | damage.element.electricity 90%",
        "Infected Clip r5 | primary: rifle | damage.element.toxin 90%",
        "Thermite Rounds r3 | primary: rifle | damage.element.heat 60%, status.chance 60%",
        "Malignant Force r3 | primary: rifle | damage.element.toxin 60%, status.chance 60%",
        "Crash Course r5 | primary: rifle | damage.ips.impact 120%",
        "Piercing Hit r5 | primary: rifle | damage.ips.puncture 90%",
        "Sawtooth Clip r5 | primary: rifle | damage.ips.slash 90%",
        "Fanged Fusillade r5 | primary: rifle | damage.ips.slash 120%",
        "Speed Trigger r5 | primary: rifle | fireRate 60%",
        "Shred r5 | primary: rifle | fireRate 30%, punchThrough +1.2 | group shred",
        "Primed Shred r10 | primary: rifle | fireRate 55%, punchThrough +2.2 | group shred",
        "Vile Acceleration r5 | primary: rifle | fireRate 90%, damage.base -15%",
        "Bane of Grineer r5 | primary: rifle | damage.faction.grineer 30% | group bane-of-grineer",
        "Primed Bane of Grineer r10 | primary: rifle | damage.faction.grineer 55% | group bane-of-grineer",
        "Bane of Corpus r5 | primary: rifle | damage.faction.corpus 30% | group bane-of-corpus",
        "Primed Bane of Corpus r10 | primary: rifle | damage.faction.corpus 55% | group bane-of-corpus",
        "Primed Bane of Orokin r10 | primary: rifle | damage.faction.orokin 55% | group bane-of-orokin",
        "Primary Acuity r10 | primary: rifle | weakPoint.damage +3.498, crit.chanceWeakPoint 349.8% | locks multishot",
        "Fast Hands r5 | primary: rifle | reload 30% | group fast-hands",
        "Magazine Warp r5 | primary: rifle | magazine 30% | group magazine-warp",
        "Tainted Mag r10 | primary: rifle | magazine 66%, reload -33%",
        "Depleted Reload r5 | primary: sniper | magazine -60%, reload 48%",
        "Firestorm r3 | primary: rifle | aoeRadius 24% | group firestorm",
        "Primed Firestorm r10 | primary: rifle | aoeRadius 44% | group firestorm",
        "Point Blank r5 | primary: shotgun | damage.base 90% | group point-blank",
        "Primed Point Blank r10 | primary: shotgun | damage.base 165% | group point-blank",
        "Hell's Chamber r5 | primary: shotgun | multishot 120% | group hells-chamber",
        "Blunderbuss r5 | primary: shotgun | crit.chance 90% | group blunderbuss",
        "Ravage r5 | primary: shotgun | crit.damage 60% | group ravage",
        "Primed Ravage r10 | primary: shotgun | crit.damage 110% | group ravage",
        "Shotgun Barrage r5 | primary: shotgun | fireRate 90% | group shotgun-barrage",
        "Shotgun Savvy r5 | primary: shotgun | status.chance 90% | group shotgun-savvy",
        "Galvanized Savvy r10 | primary: shotgun | status.chance 80%, damage.conditionOverload {"value":0.4,"times":["statusType"]} | group shotgun-savvy",
        "Lingering Torment r5 | primary: shotgun | status.duration 90%",
        "Fatal Acceleration r3 | primary: shotgun | projectileSpeed 40% | group fatal-acceleration",
        "Incendiary Coat r5 | primary: shotgun | damage.element.heat 90%",
        "Chilling Grasp r5 | primary: shotgun | damage.element.cold 90% | group chilling-grasp",
        "Primed Chilling Grasp r10 | primary: shotgun | damage.element.cold 165% | group chilling-grasp",
        "Charged Shell r5 | primary: shotgun | damage.element.electricity 90% | group charged-shell",
        "Primed Charged Shell r10 | primary: shotgun | damage.element.electricity 165% | group charged-shell",
        "Contagious Spread r5 | primary: shotgun | damage.element.toxin 90%",
        "Disruptor r5 | primary: shotgun | damage.ips.impact 90%",
        "Flechette r5 | primary: shotgun | damage.ips.puncture 90%",
        "Shredder r5 | primary: shotgun | damage.ips.slash 90%",
        "Cleanse Grineer r5 | primary: shotgun | damage.faction.grineer 30% | group cleanse-grineer",
        "Primed Cleanse Grineer r10 | primary: shotgun | damage.faction.grineer 55% | group cleanse-grineer",
        "Atomic Fallout r3 | primary: shotgun | damage.element.radiation 60%, magazine 40%",
        "Galvanized Hell r10 | primary: shotgun | multishot 110%, multishot 30% | group hells-chamber",
        "Primed Ammo Stock r10 | primary: shotgun | magazine 110% | group ammo-stock",
        "Vigilante Pursuit r5 | warframe: any |  | set vigilante",
        "Vigilante Vigor r5 | warframe: any |  | set vigilante",
        "Gladiator Aegis r5 | warframe: any |  | set gladiator",
        "Gladiator Finesse r5 | warframe: any |  | set gladiator",
        "Gladiator Resolve r5 | warframe: any |  | set gladiator",
      ]
    `);
  });

  it('write into buckets that exist', () => {
    const buckets = mods.flatMap(({ effects }) => effects);
    const unknown = buckets.filter(({ bucket }) => findBucket(bucket, library) === undefined);
    expect(unknown).toEqual([]);
  });

  it('fit one kind of weapon each, all of them for an aura, or the warframe', () => {
    const compat = mods.map(({ compat: { slots, classes, tags = [] } }) =>
      [...slots, ':', ...(classes ?? ['any']), ...tags].join(' '),
    );
    expect([...new Set(compat)].sort()).toEqual([
      'melee : any',
      'melee : glaive',
      'primary : any',
      'primary : any BEAM',
      'primary : rifle',
      'primary : rifle bow crossbow launcher sniper speargun',
      'primary : shotgun',
      'primary : sniper',
      'primary secondary melee archgun archmelee companion exalted amp railjack : any',
      'secondary : any BEAM',
      'secondary : pistol dual-pistol shotgun-sidearm dual-shotgun thrown crossbow tome',
      'warframe : any',
    ]);
  });

  it('come from the official wiki, checked against the library’s version, or 45.0.3 for the Update 45 mods brought in early (ABA-411)', () => {
    for (const { source } of mods) expect(source).toMatch(/^https:\/\/wiki\.warframe\.com\/w\//);
    expect(new Set(mods.map(({ gameVersion: v }) => v))).toEqual(new Set(['44.1.4.1', '45.0.3']));
  });
});

/** A Braton with these modules, through the engine. */
const collect = (modules: readonly object[]) => {
  const build = { ...scenario.build, weaponId: 'braton', modules };
  return collectEffects(scenarioSchema.parse({ ...scenario, build }), library);
};

const valueAt = (moduleId: string, rank: number, bucket: string) => {
  const effect = collect([{ moduleId, rank }]).effects.find((entry) => entry.bucket === bucket);
  return must(effect, `${moduleId} has no effect on ${bucket}`).value;
};

/** As the game rounds: halves go up, and floating point must not decide a half. */
const round = (value: number, digits: number) =>
  Math.round(value * 10 ** digits + 1e-9) / 10 ** digits;

const warningsOf = (...ids: readonly string[]) =>
  collect(ids.map((moduleId) => ({ moduleId }))).warnings;

describe('ranks, as the game displays them', () => {
  it.each([
    ['serration', 0, 'damage.base', 15, 0],
    ['serration', 3, 'damage.base', 60, 0],
    ['serration', 10, 'damage.base', 165, 0],
    ['amalgam-serration', 4, 'damage.base', 71, 0],
    ['amalgam-serration', 9, 'damage.base', 141, 0],
    ['amalgam-serration', 10, 'damage.base', 155, 0],
    ['hornet-strike', 5, 'damage.base', 120, 0],
    ['primed-point-blank', 0, 'damage.base', 15, 0],
    ['split-chamber', 2, 'multishot', 45, 0],
    ['point-strike', 2, 'crit.chance', 75, 0],
    ['critical-delay', 1, 'crit.chance', 66.7, 1],
    ['critical-delay', 0, 'fireRate', -3.3, 1],
    ['critical-delay', 4, 'fireRate', -16.6, 1],
    ['critical-delay', 5, 'fireRate', -20, 1],
    ['primed-pistol-gambit', 4, 'crit.chance', 85, 0],
    ['fanged-fusillade', 0, 'damage.ips.slash', 20, 0],
    ['fatal-acceleration', 0, 'projectileSpeed', 10, 0],
    ['galvanized-scope', 0, 'crit.chance', 10.9, 1],
    ['galvanized-scope', 4, 'crit.chance', 54.6, 1],
    ['galvanized-scope', 10, 'crit.chance', 120, 1],
    ['tainted-mag', 4, 'magazine', 30, 0],
    ['tainted-mag', 10, 'reload', -33, 0],
    ['depleted-reload', 2, 'magazine', -30, 0],
    ['depleted-reload', 5, 'reload', 48, 0],
    ['firestorm', 1, 'aoeRadius', 12, 0],
    ['primed-firestorm', 0, 'aoeRadius', 4, 0],
    ['primed-fulmination', 6, 'aoeRadius', 28, 0],
    ['primed-bane-of-grineer', 0, 'damage.faction.grineer', 5, 0],
    ['primed-bane-of-grineer', 10, 'damage.faction.grineer', 55, 0],
    ['primary-acuity', 0, 'weakPoint.damage', 32, 0],
    ['primary-acuity', 0, 'crit.chanceWeakPoint', 32, 0],
    ['primary-acuity', 7, 'weakPoint.damage', 254, 0],
    ['primary-acuity', 10, 'weakPoint.damage', 350, 0],
    ['pistol-acuity', 7, 'crit.chanceWeakPoint', 254, 0],
    ['magnetic-might', 1, 'damage.element.magnetic', 30, 0],
    ['thermite-rounds', 2, 'status.chance', 45, 0],
  ])('%s at rank %i: %s %d%', (...[id, rank, bucket, displayed, digits]) => {
    expect(round(valueAt(id, rank, bucket) * 100, digits)).toBe(displayed);
  });

  it('flat bonuses scale too: Vigilante Offense at rank 2 shows 0.8 m', () => {
    expect(valueAt('vigilante-offense', 2, 'punchThrough')).toBeCloseTo(0.75, 12);
  });
});

const pentaRadius = (attackId: string, ...modules: readonly ModuleInstance[]) =>
  realAttack('penta', attackId, { modules }).stats.aoeRadius?.value;

describe('Penta’s blast radius', () => {
  it('is 4 m, 4.96 m with Firestorm and 5.76 m with Primed Firestorm', () => {
    expect(pentaRadius('grenade-detonation')).toBe(4);
    const [firestorm, primed] = [{ moduleId: 'firestorm' }, { moduleId: 'primed-firestorm' }];
    expect(pentaRadius('grenade-detonation', firestorm)).toBeCloseTo(4.96, 9);
    expect(pentaRadius('grenade-detonation', primed)).toBeCloseTo(5.76, 9);
  });

  it('grows by the mod’s rank, and belongs to the explosion alone', () => {
    const firestorm = { moduleId: 'firestorm', rank: 1 };
    expect(pentaRadius('grenade-detonation', firestorm)).toBeCloseTo(4.48, 9);
    expect(pentaRadius('grenade-impact', firestorm)).toBeUndefined();
  });
});

describe('exclusive groups', () => {
  it('keep variants of one mod apart', () => {
    expect(warningsOf('cryo-rounds', 'primed-cryo-rounds')).toEqual([
      { code: 'exclusiveGroup', moduleId: 'primed-cryo-rounds', keptId: 'cryo-rounds' },
    ]);
    expect(warningsOf('point-strike', 'critical-delay')).toHaveLength(1);
    expect(warningsOf('firestorm', 'primed-firestorm')).toHaveLength(1);
    expect(warningsOf('fulmination', 'primed-fulmination')).toHaveLength(1);
  });

  it('let the rest combine: Serration, Heavy Caliber, Split Chamber and Vigilante Armaments', () => {
    const all = warningsOf('serration', 'heavy-caliber', 'split-chamber', 'vigilante-armaments');
    expect(all).toEqual([]);
  });

  it('lock multishot with Acuity', () => {
    expect(warningsOf('primary-acuity', 'split-chamber', 'vigilante-armaments')).toEqual([
      {
        code: 'lockedBucket',
        sourceId: 'split-chamber',
        bucket: 'multishot',
        lockedBy: 'primary-acuity',
      },
      {
        code: 'lockedBucket',
        sourceId: 'vigilante-armaments',
        bucket: 'multishot',
        lockedBy: 'primary-acuity',
      },
    ]);
  });
});
