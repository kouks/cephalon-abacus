import { describe, expect, it } from 'vitest';

import { STAGES } from '#data/schema/bucket.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const { damageTypes, buckets, factions } = loadRealLibrary();

/** "impact 1.5, heat 0.5" */
const describeMap = (map: object) =>
  Object.entries(map)
    .map(([key, value]) => `${key} ${String(value)}`)
    .join(', ');

describe('damageTypes.json', () => {
  const rules = [...damageTypes.values()];

  it('has the 23 types in their groups', () => {
    const groups = rules.map(({ group }) => group);
    const count = (name: string) => groups.filter((group) => group === name).length;
    const counts = ['physical', 'primary', 'secondary', 'special', 'combined'].map(count);
    expect(counts).toEqual([3, 4, 6, 7, 3]);
  });

  it('pairs Tau with each physical type (the wiki’s Tau Damage page)', () => {
    const pairs = rules
      .filter(({ group }) => group === 'combined')
      .map(({ id, combinesFrom = [] }) => `${combinesFrom.join(' + ')} = ${id}`);
    expect(pairs).toEqual(['impact + tau = bind', 'puncture + tau = marrow', 'slash + tau = rend']);
  });

  it('makes every secondary from two primaries, and every pair of primaries once', () => {
    const pairs = rules
      .filter(({ group }) => group === 'secondary')
      .map(({ id, combinesFrom = [] }) => `${combinesFrom.join(' + ')} = ${id}`);
    expect(pairs).toEqual([
      'heat + cold = blast',
      'electricity + toxin = corrosive',
      'heat + toxin = gas',
      'cold + electricity = magnetic',
      'heat + electricity = radiation',
      'cold + toxin = viral',
    ]);
  });

  it('has the layer rules of BIBLE §10', () => {
    const special = rules
      .map(({ id, layers, bypassArmor }) => {
        const armor = bypassArmor ? ', ignores armor' : '';
        return `${id}: ${describeMap(layers)}${armor}`;
      })
      .filter((rule) => !rule.endsWith(': overguard 1, shield 1, health 1'));
    expect(special).toEqual([
      'toxin: overguard 1, health 1',
      'void: overguard 1.5, shield 1, health 1',
      'true: overguard 1, health 1, ignores armor',
      'cinematic: overguard 1, shield 1, health 1, ignores armor',
      'finisher: overguard 1, shield 1, health 1, ignores armor',
      'shield-drain: overguard 1, shield 1',
      'energy-drain: ',
    ]);
  });

  it('gives a proc to every type that has one', () => {
    const without = rules.filter(({ proc }) => proc === undefined).map(({ id }) => id);
    expect(without).toEqual(['true', 'cinematic', 'finisher', 'shield-drain', 'energy-drain']);
    const procs = rules.flatMap(({ proc = [] }) => proc);
    expect(new Set(procs).size).toBe(18);
  });
});

describe('factions.json', () => {
  it('has the table of BIBLE §10', () => {
    const table = [...factions.values()].map(
      ({ id, damageProfile, factionModGroup = '-' }) =>
        `${id} (${factionModGroup}): ${describeMap(damageProfile)}`,
    );
    expect(table).toMatchInlineSnapshot(`
      [
        "grineer (grineer): impact 1.5, corrosive 1.5",
        "kuva-grineer (grineer): impact 1.5, corrosive 1.5, heat 0.5",
        "scaldra (scaldra): impact 1.5, corrosive 1.5, gas 0.5",
        "corpus (corpus): puncture 1.5, magnetic 1.5",
        "corpus-amalgam (corpus): electricity 1.5, magnetic 1.5, blast 0.5",
        "techrot (techrot): magnetic 1.5, gas 1.5, cold 0.5",
        "infested (infested): slash 1.5, heat 1.5",
        "infested-deimos (infested): blast 1.5, gas 1.5, viral 0.5",
        "orokin (orokin): puncture 1.5, viral 1.5, radiation 0.5",
        "sentient (sentient): cold 1.5, radiation 1.5, corrosive 0.5",
        "narmer (-): slash 1.5, toxin 1.5, magnetic 0.5",
        "murmur (murmur): electricity 1.5, radiation 1.5, viral 0.5",
        "zariman (-): void 1.5",
        "anarchs (-): impact 1.5, electricity 1.5, radiation 0.5",
        "sump-dazannah (-): impact 1.5, tau 1.5, radiation 0.5",
        "fornax-drowners (sentient): cold 1.5, electricity 1.5, toxin 0.5",
        "stalker (-): ",
        "thrax-spectral (-): impact 0, puncture 0, slash 0, heat 0, cold 0, electricity 0, toxin 0, blast 0, corrosive 0, gas 0, magnetic 0, radiation 0, viral 0, void 10, tau 0, bind 0, marrow 0, rend 0, true 0, cinematic 0, finisher 0, shield-drain 0, energy-drain 0",
        "neutral (-): ",
      ]
    `);
  });

  it('keeps the mod groups apart from the damage profiles', () => {
    const groupOf = (id: string) => factions.get(id)?.factionModGroup;
    expect(groupOf('kuva-grineer')).toBe('grineer');
    expect(groupOf('scaldra')).not.toBe('grineer');
    expect(groupOf('techrot')).not.toBe('infested');
    expect(groupOf('narmer')).toBeUndefined();
  });
});

describe('buckets.json', () => {
  const all = [...buckets.values()];

  it('limits six buckets to a body part', () => {
    const limited = all.flatMap(({ id, bodyPart }) =>
      bodyPart === undefined ? [] : [[id, bodyPart]],
    );
    expect(limited).toEqual([
      ['crit.chanceHeadshot', 'head'],
      ['crit.chanceWeakPoint', 'weakPoint'],
      ['weakPoint.damage', 'weakPoint'],
      ['headshot.damage', 'head'],
      ['bodyshot.damage', 'body'],
      ['incarnon.charge', 'head'],
    ]);
  });

  it('has every bucket of BIBLE §5', () => {
    const table = all.map(({ id, op, stage, scope, members = '', max = '' }) =>
      [id, op, stage, describeMap(scope), members, max].join(' | '),
    );
    expect(table).toMatchInlineSnapshot(`
      [
        "base.damage | ADD | composition | direct 1, proc 1, aoe 1 |  | ",
        "damage.base | STACKING_MULTIPLY | composition | direct 1, proc 1, extraHit 1, aoe 1 |  | ",
        "damage.conditionOverload | STACKING_MULTIPLY | composition | direct 1, proc 1, aoe 1, extraHit 1 |  | ",
        "damage.ips | STACKING_MULTIPLY | composition | direct 1, aoe 1 | impact,puncture,slash | ",
        "damage.ipsFromBase | STACKING_MULTIPLY | composition | direct 1, aoe 1 |  | ",
        "damage.element | STACKING_MULTIPLY | composition | direct 1, proc 1, aoe 1 | heat,cold,electricity,toxin,blast,corrosive,gas,magnetic,radiation,viral,tau | ",
        "damage.elementNoCombine | STACKING_MULTIPLY | composition | direct 1, proc 1, aoe 1 | heat,cold,electricity,toxin,blast,corrosive,gas,magnetic,radiation,viral | ",
        "damage.faction | STACKING_MULTIPLY | hit | direct 1, proc 2, extraHit 2, aoe 1 | factionModGroup | ",
        "damage.multiplier | STACKING_MULTIPLY | composition | direct 1, proc 1, extraHit 1, aoe 1 | any | ",
        "damage.final | MULTIPLY | hit | direct 1, aoe 1 | any | ",
        "damage.overguard | MULTIPLY | hit | direct 1, aoe 1 |  | ",
        "base.critChance | ADD | stats | direct 1, proc 1, aoe 1 |  | ",
        "crit.chance | STACKING_MULTIPLY | stats | direct 1, proc 1, aoe 1 |  | ",
        "crit.chanceCombo | STACKING_MULTIPLY | stats | direct 1, aoe 1 |  | ",
        "crit.chanceFlat | ADD | crit | direct 1, aoe 1 |  | ",
        "crit.chanceHeadshot | STACKING_MULTIPLY | crit | direct 1 |  | ",
        "crit.chanceLeast | ADD | crit | direct 1, aoe 1 |  | ",
        "crit.chanceWeakPoint | STACKING_MULTIPLY | crit | direct 1 |  | ",
        "base.critMultiplier | ADD | stats | direct 1, proc 1, aoe 1 |  | ",
        "crit.damage | STACKING_MULTIPLY | stats | direct 1, proc 1, aoe 1 |  | ",
        "crit.damageFlat | ADD | crit | direct 1, aoe 1 |  | ",
        "crit.damageFinal | MULTIPLY | crit | direct 1, aoe 1 |  | ",
        "crit.enhance | ADD | crit | direct 1, aoe 1 |  | ",
        "attrition.chance | ADD | crit | direct 1, aoe 1 |  | ",
        "attrition.damage | ADD | crit | direct 1, aoe 1 |  | ",
        "base.statusChance | ADD | stats | direct 1, aoe 1 |  | ",
        "status.chance | STACKING_MULTIPLY | stats | direct 1, aoe 1 |  | ",
        "status.chanceCombo | STACKING_MULTIPLY | stats | direct 1, aoe 1 |  | ",
        "status.chanceFlat | ADD | stats | direct 1, aoe 1 |  | ",
        "status.duration | STACKING_MULTIPLY | stats | proc 1 |  | ",
        "status.damage | STACKING_MULTIPLY | proc | proc 1 |  | ",
        "status.damageOf | STACKING_MULTIPLY | proc | proc 1 | any | ",
        "status.most | ADD | target |  | any | ",
        "status.held | ADD | target |  | any | ",
        "base.multishot | ADD | stats | direct 1, aoe 1 |  | ",
        "multishot | STACKING_MULTIPLY | stats | direct 1, aoe 1 |  | ",
        "fireRate | STACKING_MULTIPLY | stats |  |  | ",
        "fireRate.undoubled | STACKING_MULTIPLY | stats |  |  | ",
        "reload | STACKING_MULTIPLY | stats |  |  | ",
        "base.magazine | ADD | stats |  |  | ",
        "magazine | STACKING_MULTIPLY | stats |  |  | ",
        "base.ammoMax | ADD | stats |  |  | ",
        "ammoMax | STACKING_MULTIPLY | stats |  |  | ",
        "holsterReload | ADD | stats |  |  | ",
        "ammoEfficiency | ADD | stats |  |  | 0.75",
        "ammoCost | MULTIPLY | stats |  |  | ",
        "weakPoint.damage | ADD | hit | direct 1 |  | ",
        "headshot.damage | STACKING_MULTIPLY | hit | direct 1, aoe 1, proc 2 |  | ",
        "bodyshot.damage | STACKING_MULTIPLY | hit | direct 1, proc 2 |  | ",
        "heavy.efficiency | ADD | combo |  |  | 0.9",
        "heavy.windUp | STACKING_MULTIPLY | stats |  |  | ",
        "combo.initial | ADD | combo |  |  | ",
        "combo.duration | ADD | combo |  |  | ",
        "armor.shatter | ADD | stats |  |  | ",
        "armor.wear | ADD | stats |  |  | ",
        "combo.onStatus | ADD | combo |  | any | ",
        "combo.onCast | ADD | combo |  |  | ",
        "combo.perSecond | ADD | combo |  |  | ",
        "combo.chance | ADD | combo |  |  | ",
        "tennokai.enabled | ADD | combo |  |  | ",
        "tennokai.chance | STACKING_MULTIPLY | combo |  |  | ",
        "tennokai.window | ADD | combo |  |  | ",
        "tennokai.every | ADD | combo |  |  | ",
        "tennokai.windUp | STACKING_MULTIPLY | stats |  |  | ",
        "range | ADD | stats |  |  | ",
        "falloffDistance | STACKING_MULTIPLY | stats |  |  | ",
        "aoeRadius | STACKING_MULTIPLY | stats |  |  | ",
        "aoeRadiusFlat | ADD | stats |  |  | ",
        "bounces | ADD | stats |  |  | ",
        "statusSpread | ADD | stats |  |  | ",
        "statusSpread.cold | ADD | stats |  |  | ",
        "statusSpreadRadius | ADD | stats |  |  | ",
        "punchThrough | ADD | stats |  |  | ",
        "incarnon.charge | STACKING_MULTIPLY | stats | direct 1 |  | ",
        "projectileSpeed | STACKING_MULTIPLY | stats |  |  | ",
        "enemy | MULTIPLY | target |  | armor,damage,health,shield,shield-capacity,status | ",
        "enemy.damageByType | MULTIPLY | target |  | impact,puncture,slash,heat,cold,electricity,toxin,blast,corrosive,gas,magnetic,radiation,viral,void,tau,bind,marrow,rend,true,cinematic,finisher,shield-drain,energy-drain | ",
      ]
    `);
  });

  it('names a valid stage for every bucket, and uses every stage', () => {
    expect(new Set(all.map(({ stage }) => stage))).toEqual(new Set(STAGES));
  });

  it('applies faction bonuses twice to DoTs and extra hits', () => {
    expect(buckets.get('damage.faction')?.scope).toEqual({
      direct: 1,
      proc: 2,
      extraHit: 2,
      aoe: 1,
    });
  });
});

describe('every item', () => {
  it('was checked against the version its file targets, or Update 45 for what it brought', () => {
    const newer = [...damageTypes.values(), ...buckets.values(), ...factions.values()]
      .filter(({ gameVersion }) => gameVersion !== '44.1.4.1')
      .map(({ id, gameVersion }) => `${id} ${gameVersion}`);
    expect(newer).toEqual([
      'bind 45.0.3',
      'marrow 45.0.3',
      'rend 45.0.3',
      'crit.chanceHeadshot 45.0.5.1',
      'crit.chanceLeast 45.0.3',
      'status.damageOf 45.0.3',
      'status.most 45.0.3',
      'status.held 45.0.3',
      'armor.wear 45.0.3',
      'combo.onCast 45.0.3',
      'combo.perSecond 45.0.3',
      'falloffDistance 45.0.5.1',
      'aoeRadiusFlat 45.0.3',
      'bounces 45.0.3',
      'statusSpread 45.0.3',
      'statusSpread.cold 45.0.5.1',
      'statusSpreadRadius 45.0.3',
      'sump-dazannah 45.0.5.1',
      'fornax-drowners 45.0.5.1',
    ]);
  });
});
