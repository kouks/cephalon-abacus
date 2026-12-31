/** Words without spaces, in their order. */
const each = (words: string) => words.split(' ');

/*
 * What a packed link writes as a number, its place here: the first in the fewest bits, so the most
 * common lead. Both lists are frozen: every link shared so far reads them by place, so add at the
 * end alone, and never change, move or take out one (`words.test.ts`).
 */

/** The keys of a build, its fight and its graphs, then a riven's stats. */
export const KEYS: readonly string[] = [
  ...each(
    'id build slots exilus arcane polarities buffs shared enemy aim runs graphs title series',
  ),
  ...each('apiVersion label seed weaponId level abilityStrength warframe group formation stance'),
  ...each('combo evolutions conditionals overrides sourceId trigger state name moduleId rank'),
  ...each('0 1 2 3 4 5 6 7 builds selected compared colours baseline files pieces attackId all'),
  ...each('incarnonForm modules elementOrder progenitor player sniperCombo heavyAt aiming element'),
  ...each('heavyOnOpportunity holsterReload reloadByCast stacks health shields overshields armor'),
  ...each('energy maxEnergy steelPath faction modifiers layer left broken statuses dots adapted'),
  ...each('parts shield overguard status tier count head body weakPoint missBy miss distance'),
  ...each('duration mode run killRate castRate roster targeting retarget share rule radius placed'),
  ...each('x y pct aura arcane1 arcane2 shard1 shard2 shard3 shard4 shard5 target'),
  ...each(
    'critChance critDamage multishot damage statusChance toxin heat cold electricity fireRate',
  ),
  ...each('attackSpeed reloadSpeed statusDuration statusDamage ammoEfficiency weakPointDamage'),
  ...each('viral corrosive magnetic radiation blast gas impact puncture slash grineer corpus'),
  ...each('infested orokin scaldra techrot critChanceHeavy slideCritChance weakPointCritChance'),
  ...each('magazine ammoMax projectileSpeed punchThrough range comboDuration initialCombo'),
  ...each('heavyEfficiency comboChance comboGainChance finisherDamage recoil zoom heavyWindUp'),
  ...each('reloadWhileHolstered heavyDamage slamDamage parryAngle'),
  ...each('abilityRange abilityDuration headshots'),
];

/** The words and whole values links share: graphs, the group a picker starts from, and the like. */
export const VALUES: readonly unknown[] = [
  ...each('madurai naramon vazarin universal crits health gauge combo overguard shield armor'),
  ...each('damage Damage'),
  ...[true, { head: 0.5, body: 0.5 }, { id: 'dot', title: 'DoT by status', series: ['dot'] }],
  { id: 'gauge', title: 'Incarnon gauge', series: ['gauge'] },
  { id: 'types', title: 'Damage by type', series: ['types'] },
  { id: 'alive', title: 'Enemies alive', series: ['alive'] },
  { id: 'target', title: 'Target’s health', series: ['target'] },
  { id: 'combo', title: 'Combo', series: ['combo', 'tennokai'] },
  { id: 'layers', title: 'Layers', series: ['overguard', 'shield', 'armor', 'health'] },
  { id: 'layers', title: 'Layers', series: ['overguard', 'shield', 'target'] },
  { id: 'damage', title: 'Damage', series: ['crits', 'health'] },
  { id: 'damage', title: 'Damage', series: ['reached', 'group'] },
  [
    { id: 'kuva-heavy-gunner-eximus', count: 2 },
    { id: 'kuva-heavy-gunner', share: 0.3 },
    { id: 'kuva-lancer', share: 0.45 },
    { id: 'kuva-butcher', share: 0.25 },
  ],
  ...[{ rule: 'value' }, { head: 1, body: 0 }, false, null, [], {}],
  ...['DoT by status', 'Damage by type', 'Enemies alive', 'Target’s health', 'Incarnon gauge'],
  ...each(
    'Layers Combo Custom custom layers magazine dot types reached group target alive tennokai',
  ),
  ...each('umbra none zenurik unairu penjaga on off expected montecarlo value density compare'),
  ...each('hallway single-file spread packs huddle form neutral forward block forward-block'),
  // Firing modes, damage types, statuses, factions and what conditionals wait for.
  ...each('normal incarnon-form charged-shot alt-fire auto heavy slide slam heavy-slam'),
  ...each(
    'impact puncture slash heat cold electricity toxin blast corrosive gas magnetic radiation',
  ),
  ...each('viral void tau virus corrosion detonate ignite freeze tesla-chain poison gas-cloud'),
  ...each('disrupt confusion bleed weakened knockback grineer kuva-grineer corpus corpus-amalgam'),
  ...each('infested infested-deimos orokin sentient scaldra techrot murmur zariman'),
  ...each('onKill onHit onCrit onHeadshot onReload onStatus onMeleeKill onHeatKill onColdKill'),
  ...each('onWeakPointHit onWeakPointKill onAbilityCast onReloadFromEmpty onStatus:heat'),
  ...each('onStatus:cold onStatus:toxin onStatus:electricity whileAiming whileAirborne'),
  ...each('whileSliding whileChanneling incarnonFormActive perEnemyAffected'),
];
