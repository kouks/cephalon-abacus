import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Attack } from '#data/schema/attack.ts';
import { attackTriggerSchema } from '#data/schema/attack.ts';
import type { Weapon } from '#data/schema/weapon.ts';

import { realLibrary as library, seedWeapons as weapons } from './realAttack.ts';

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const totalOf = ({ damage }: Attack) => Number(sum(Object.values(damage)).toFixed(2));

const percent = (share: number) => `${Number((share * 100).toFixed(2))}%`;

/** An attack as the arsenal and the wiki's infobox show it, unmodded and per pellet. */
const describeAttack = (attack: Attack) => {
  const { trigger, critChance, critMultiplier, statusChance, fireRate, multishot } = attack;
  const types = Object.entries(attack.damage).map(([type, amount]) => `${type} ${amount}`);
  const rate = Number(fireRate.toFixed(2));
  return [
    trigger,
    `${totalOf(attack)} (${types.join(', ')})${multishot === 1 ? '' : ` x${multishot}`}`,
    `crit ${percent(critChance)} ${critMultiplier}x`,
    `status ${percent(statusChance)}`,
    `${rate}/s`,
  ].join(' | ');
};

const describeAmmo = ({ ammo }: Weapon) =>
  ammo?.reloadStyle === 'magazine'
    ? `${ammo.magazine} / ${ammo.maxAmmo ?? '-'}, ${ammo.reloadTime} s`
    : '-';

const rowsOf = (weapon: Weapon) =>
  weapon.attacks.map(
    (attack) =>
      `${weapon.name}, ${attack.name}: ${describeAttack(attack)} | ${describeAmmo(weapon)}`,
  );

const SHOWN = new Set([
  'id',
  'name',
  'damage',
  'trigger',
  'shotType',
  'multishot',
  'critChance',
  'critMultiplier',
  'statusChance',
  'fireRate',
]);

/** What the arsenal doesn't show: timing, geometry, procs and flags. */
const describeRest = (attack: Attack) => {
  const rest = Object.entries(attack).filter(([key]) => !SHOWN.has(key));
  return `${attack.shotType} ${JSON.stringify(Object.fromEntries(rest)).replaceAll('"', '')}`;
};

const restOf = (weapon: Weapon) =>
  weapon.attacks.map((attack) => `${weapon.name}, ${attack.name}: ${describeRest(attack)}`);

const describeWhole = ({ id, slot, class: classes, compatTags, zoomLevels = [] }: Weapon) => {
  const zooms = zoomLevels.map(({ zoom, effects }) => `${zoom}x ${JSON.stringify(effects)}`);
  return [id, slot, classes, compatTags ?? [], zooms].join(' | ').replaceAll('"', '');
};

const attacks = weapons.flatMap((weapon) => weapon.attacks);

const find = (id: string) => must(library.weapons.get(id), `No weapon "${id}"`);

describe('the seed weapons', () => {
  it('have the unmodded stats of the wiki', () => {
    expect(weapons.flatMap(rowsOf)).toMatchInlineSnapshot(`
      [
        "Braton, Normal Attack: auto | 24 (impact 7.92, puncture 7.92, slash 8.16) | crit 12% 1.6x | status 6% | 8.75/s | 45 / 540, 2 s",
        "Soma Prime, Fully Spooled: autoSpool | 12 (impact 1.2, puncture 4.8, slash 6) | crit 30% 3x | status 10% | 15/s | 200 / 800, 3 s",
        "Tigris Prime, Normal Attack: duplex | 195 (impact 19.5, puncture 19.5, slash 156) x8 | crit 10% 2x | status 11.25% | 2/s | 2 / 120, 1.8 s",
        "Hek, Normal Attack: semi | 75 (impact 11.25, puncture 48.75, slash 15) x7 | crit 10% 2x | status 10.71% | 2.17/s | 4 / 120, 2 s",
        "Felarx, Normal Attack: auto | 190 (impact 38, puncture 68.4, slash 83.6) x4 | crit 20% 2x | status 5.5% | 3/s | -",
        "Phenmor, Normal Attack: semi | 140 (puncture 42, slash 98) | crit 20% 2x | status 20% | 3/s | 30 / 540, 2.8 s",
        "Torid, Grenade Impact: semi | 100 (toxin 100) | crit 15% 2x | status 23% | 1.5/s | 5 / 60, 1.7 s",
        "Torid, Poison Cloud: semi | 40 (toxin 40) | crit 15% 2x | status 25% | 1/s | 5 / 60, 1.7 s",
        "Vectis, Normal Attack: semi | 225 (impact 90, puncture 78.75, slash 56.25) | crit 25% 2x | status 30% | 1.5/s | 1 / 72, 1 s",
        "Vectis Prime, Normal Attack: semi | 350 (impact 140, puncture 157.5, slash 52.5) | crit 30% 2x | status 30% | 2.67/s | 2 / 72, 0.85 s",
        "Paris, Uncharged Shot: semi | 160 (impact 8, puncture 120, slash 32) | crit 30% 2x | status 10% | 1/s | 1 / 72, 0.65 s",
        "Paris, Charged Shot: charge | 320 (impact 16, puncture 256, slash 48) | crit 30% 2x | status 10% | 1/s | 1 / 72, 0.65 s",
        "Burston, Normal Attack: burst | 30 (impact 10, puncture 10, slash 10) | crit 6% 1.6x | status 18% | 5/s | 45 / 540, 2 s",
        "Amprex, Normal Attack: held | 22 (electricity 22) | crit 32% 2.2x | status 22% | 12/s | 100 / 700, 2.6 s",
        "Penta, Grenade Impact: active | 75 (impact 75) | crit 10% 2x | status 10% | 1/s | 5 / 20, 2.5 s",
        "Penta, Grenade Detonation: active | 350 (blast 350) | crit 10% 2x | status 10% | 1/s | 5 / 20, 2.5 s",
        "Nagantaka Prime, Semi-Auto: semi | 173 (impact 1.73, puncture 15.57, slash 155.7) | crit 25% 2.3x | status 39% | 2.5/s | 11 / 540, 2.3 s",
        "Nagantaka Prime, Burst Shot: burst | 173 (impact 1.73, puncture 15.57, slash 155.7) | crit 25% 2.3x | status 39% | 5/s | 11 / 540, 2.3 s",
        "Kohm, Fully Spooled: autoSpool | 30 (impact 6, puncture 6, slash 18) x12 | crit 11% 2.3x | status 6.25% | 3.67/s | 245 / 960, 2 s",
        "Kuva Kohm, Fully Spooled: autoSpool | 20 (impact 4, puncture 4, slash 12) x12 | crit 19% 2.3x | status 7.5% | 4.17/s | 209 / 836, 2 s",
        "Lex, Normal Attack: semi | 130 (impact 13, puncture 104, slash 13) | crit 20% 2x | status 10% | 1.08/s | 6 / 210, 2.35 s",
        "Kuva Nukor, Normal Attack: held | 21 (radiation 21) | crit 7% 5x | status 50% | 10/s | 77 / 210, 2 s",
        "Laetum, Normal Attack: semi | 160 (impact 64, slash 96) | crit 22% 2.2x | status 22% | 2.5/s | 12 / 210, 2 s",
        "Gram Prime, Normal Attack: semi | 300 (impact 60, puncture 15, slash 225) | crit 32% 2.6x | status 32% | 0.8/s | -",
        "Gram Prime, Heavy Attack: charge | 1800 (impact 360, puncture 90, slash 1350) | crit 32% 2.6x | status 32% | 0.8/s | -",
        "Gram Prime, Second Heavy Attack: charge | 1800 (impact 360, puncture 90, slash 1350) | crit 32% 2.6x | status 32% | 0.8/s | -",
        "Gram Prime, Slide Attack: semi | 600 (impact 120, puncture 30, slash 450) | crit 32% 2.6x | status 32% | 0.8/s | -",
        "Gram Prime, Slam Attack: semi | 600 (impact 600) | crit 32% 2.6x | status 10% | 0.8/s | -",
        "Gram Prime, Heavy Slam Attack: semi | 900 (blast 900) | crit 32% 2.6x | status 10% | 0.8/s | -",
        "Nikana Prime, Normal Attack: semi | 198 (impact 9.9, puncture 9.9, slash 178.2) | crit 28% 2.4x | status 28% | 1.08/s | -",
        "Nikana Prime, Heavy Attack: charge | 990 (impact 49.5, puncture 49.5, slash 891) | crit 28% 2.4x | status 28% | 1.08/s | -",
        "Nikana Prime, Second Heavy Attack: charge | 990 (impact 49.5, puncture 49.5, slash 891) | crit 28% 2.4x | status 28% | 1.08/s | -",
        "Nikana Prime, Slide Attack: semi | 396 (impact 19.8, puncture 19.8, slash 356.4) | crit 28% 2.4x | status 28% | 1.08/s | -",
        "Nikana Prime, Slam Attack: semi | 396 (impact 396) | crit 28% 2.4x | status 10% | 1.08/s | -",
        "Nikana Prime, Heavy Slam Attack: semi | 594 (blast 594) | crit 28% 2.4x | status 10% | 1.08/s | -",
        "Orthos Prime, Normal Attack: semi | 234 (impact 35.1, puncture 35.1, slash 163.8) | crit 24% 2.2x | status 36% | 1.17/s | -",
        "Orthos Prime, Heavy Attack: charge | 1404 (impact 210.6, puncture 210.6, slash 982.8) | crit 24% 2.2x | status 36% | 1.17/s | -",
        "Orthos Prime, Second Heavy Attack: charge | 1404 (impact 210.6, puncture 210.6, slash 982.8) | crit 24% 2.2x | status 36% | 1.17/s | -",
        "Orthos Prime, Slide Attack: semi | 468 (impact 70.2, puncture 70.2, slash 327.6) | crit 24% 2.2x | status 36% | 1.17/s | -",
        "Orthos Prime, Slam Attack: semi | 468 (blast 468) | crit 24% 2.2x | status 10% | 1.17/s | -",
        "Orthos Prime, Heavy Slam Attack: semi | 702 (blast 702) | crit 24% 2.2x | status 10% | 1.17/s | -",
        "Heat Dagger, Normal Attack: semi | 208 (heat 62, impact 14, puncture 76, slash 56) | crit 14% 1.6x | status 14% | 0.75/s | -",
        "Heat Dagger, Heavy Attack: charge | 520 (heat 155, impact 35, puncture 190, slash 140) | crit 14% 1.6x | status 14% | 0.75/s | -",
        "Heat Dagger, Heavy Attack Second Hit: semi | 520 (heat 155, impact 35, puncture 190, slash 140) | crit 14% 1.6x | status 14% | 0.75/s | -",
        "Heat Dagger, Second Heavy Attack: charge | 520 (heat 155, impact 35, puncture 190, slash 140) | crit 14% 1.6x | status 14% | 0.75/s | -",
        "Heat Dagger, Second Heavy Attack Second Hit: semi | 520 (heat 155, impact 35, puncture 190, slash 140) | crit 14% 1.6x | status 14% | 0.75/s | -",
        "Heat Dagger, Slide Attack: semi | 416 (heat 124, impact 28, puncture 152, slash 112) | crit 14% 1.6x | status 14% | 0.75/s | -",
        "Heat Dagger, Slam Attack: semi | 416 (heat 416) | crit 14% 1.6x | status 10% | 0.75/s | -",
        "Heat Dagger, Heavy Slam Attack: semi | 624 (heat 624) | crit 14% 1.6x | status 10% | 0.75/s | -",
        "Innodem, Normal Attack: semi | 360 (impact 36, puncture 144, slash 180) | crit 22% 2x | status 22% | 0.75/s | -",
        "Innodem, Heavy Attack: charge | 900 (impact 90, puncture 360, slash 450) | crit 22% 2x | status 22% | 0.75/s | -",
        "Innodem, Heavy Attack Second Hit: semi | 900 (impact 90, puncture 360, slash 450) | crit 22% 2x | status 22% | 0.75/s | -",
        "Innodem, Second Heavy Attack: charge | 900 (impact 90, puncture 360, slash 450) | crit 22% 2x | status 22% | 0.75/s | -",
        "Innodem, Second Heavy Attack Second Hit: semi | 900 (impact 90, puncture 360, slash 450) | crit 22% 2x | status 22% | 0.75/s | -",
        "Innodem, Slide Attack: semi | 720 (impact 72, puncture 288, slash 360) | crit 22% 2x | status 22% | 0.75/s | -",
        "Innodem, Slam Attack: semi | 720 (impact 720) | crit 22% 2x | status 10% | 0.75/s | -",
        "Innodem, Heavy Slam Attack: semi | 1080 (blast 1080) | crit 22% 2x | status 10% | 0.75/s | -",
        "Glaive Prime, Normal Attack: semi | 164 (impact 24.6, puncture 24.6, slash 114.8) | crit 22% 2x | status 30% | 1.25/s | -",
        "Glaive Prime, Slide Attack: semi | 328 (impact 49.2, puncture 49.2, slash 229.6) | crit 22% 2x | status 30% | 1.25/s | -",
        "Glaive Prime, Throw: semi | 180 (impact 27, puncture 27, slash 126) | crit 24% 2.2x | status 32% | 1.25/s | -",
        "Glaive Prime, Throw Bounce Explosion: semi | 296 (blast 296) x0 | crit 24% 2.2x | status 32% | 1.25/s | -",
        "Glaive Prime, Throw Recall Explosion: semi | 592 (blast 592) | crit 24% 2.2x | status 32% | 1.25/s | -",
        "Glaive Prime, Charged Throw: charge | 360 (impact 54, puncture 54, slash 252) | crit 26% 2.4x | status 34% | 0.83/s | -",
        "Glaive Prime, Charged Throw Bounce Explosion: charge | 592 (blast 592) x0 | crit 26% 2.4x | status 34% | 1.25/s | -",
        "Glaive Prime, Charged Throw Recall Explosion: charge | 1184 (blast 1184) | crit 26% 2.4x | status 34% | 1.25/s | -",
        "Glaive Prime, Slam Attack: semi | 328 (impact 328) | crit 22% 2x | status 10% | 1.25/s | -",
        "Glaive Prime, Heavy Slam Attack: semi | 492 (blast 492) | crit 22% 2x | status 10% | 1.25/s | -",
        "Exalted Umbra Blade, Normal Attack: semi | 250 (impact 37.5, puncture 37.5, slash 175) | crit 15% 2x | status 15% | 0.83/s | -",
        "Exalted Umbra Blade, Energy Wave: semi | 250 (impact 37.5, puncture 37.5, slash 175) | crit 15% 2x | status 15% | 0.83/s | -",
        "Exalted Umbra Blade, Heavy Attack: charge | 1250 (impact 187.5, puncture 187.5, slash 875) | crit 15% 2x | status 15% | 0.83/s | -",
        "Exalted Umbra Blade, Slide Attack: semi | 536 (impact 80.4, puncture 80.4, slash 375.2) | crit 15% 2x | status 15% | 0.83/s | -",
        "Exalted Umbra Blade, Slide Energy Wave: semi | 536 (impact 80.4, puncture 80.4, slash 375.2) | crit 15% 2x | status 15% | 0.83/s | -",
        "Exalted Umbra Blade, Slam Attack: semi | 500 (impact 500) | crit 15% 2x | status 10% | 0.83/s | -",
        "Exalted Umbra Blade, Heavy Slam Attack: semi | 750 (blast 750) | crit 15% 2x | status 10% | 0.83/s | -",
      ]
    `);
  });

  it('have the timing and geometry of the wiki', () => {
    expect(weapons.flatMap(restOf)).toMatchInlineSnapshot(`
      [
        "Braton, Normal Attack: hitscan {ammoCost:1,range:300,flags:[canHeadshot,canCrit]}",
        "Soma Prime, Fully Spooled: hitscan {ammoCost:1,spool:{shotsToMax:4,startRate:0.25,perShot:0.3},range:300,flags:[canHeadshot,canCrit]}",
        "Tigris Prime, Normal Attack: hitscan {ammoCost:1,falloff:{start:10,end:20,minPct:0.5128},range:300,flags:[canHeadshot,canCrit]}",
        "Hek, Normal Attack: hitscan {ammoCost:1,falloff:{start:10,end:20,minPct:0.2},range:300,flags:[canHeadshot,canCrit]}",
        "Felarx, Normal Attack: projectile {ammoCost:1,falloff:{start:14,end:28,minPct:0.0053},throughBodies:all,range:300,projectileSpeed:100,gunCOMode:multiplicative,flags:[canHeadshot,canCrit]}",
        "Phenmor, Normal Attack: projectile {ammoCost:1,projectileSpeed:120,flags:[canHeadshot,canCrit]}",
        "Torid, Grenade Impact: projectile {ammoCost:1,throughBodies:none,projectileSpeed:40,linkedAttacks:[poison-cloud],gunCOMode:multiplicative,flags:[canHeadshot,canCrit]}",
        "Torid, Poison Cloud: aoe {ammoCost:0,aoe:{radius:3,centerPct:1,edgePct:0},explosionDelay:1,repeats:{count:10,every:1},gunCOMode:multiplicative,flags:[canCrit,isAoE]}",
        "Vectis, Normal Attack: hitscan {ammoCost:1,falloff:{start:400,end:600,minPct:0.5},punchThrough:1,range:1000,flags:[canHeadshot,canCrit]}",
        "Vectis Prime, Normal Attack: hitscan {ammoCost:1,falloff:{start:400,end:600,minPct:0.5},punchThrough:1,range:1000,flags:[canHeadshot,canCrit]}",
        "Paris, Uncharged Shot: projectile {ammoCost:1,projectileSpeed:70,flags:[canHeadshot,canCrit]}",
        "Paris, Charged Shot: projectile {ammoCost:1,chargeTime:0.5,afterCharge:reload,punchThrough:2,projectileSpeed:85,gunCOMode:{partial:0.5},flags:[canHeadshot,canCrit]}",
        "Burston, Normal Attack: hitscan {ammoCost:1,burstCount:3,burstDelay:0.061,range:300,flags:[canHeadshot,canCrit]}",
        "Amprex, Normal Attack: continuous {ammoCost:0.5,beam:{rampStartPct:0.3,rampTime:0.6,decayDelay:0.8,decayTime:2,chain:{targets:3,range:10,share:0.5,hops:true}},range:18,flags:[canHeadshot,canCrit,mergeMultishotHits]}",
        "Penta, Grenade Impact: projectile {ammoCost:1,projectileSpeed:20,linkedAttacks:[grenade-detonation],flags:[canHeadshot,canCrit]}",
        "Penta, Grenade Detonation: aoe {ammoCost:0,aoe:{radius:4,centerPct:1,edgePct:0.5},flags:[canCrit,isAoE]}",
        "Nagantaka Prime, Semi-Auto: projectile {ammoCost:1,projectileSpeed:100,forcedProcs:[{status:knockback,count:1}],flags:[canHeadshot,canCrit]}",
        "Nagantaka Prime, Burst Shot: projectile {ammoCost:1,burstCount:magazine,burstDelay:0.11,projectileSpeed:100,forcedProcs:[{status:knockback,count:1}],flags:[canHeadshot,canCrit]}",
        "Kohm, Fully Spooled: hitscan {ammoCost:4,spool:{shotsToMax:5,startRate:0.2,perShot:0.2},falloff:{start:15,end:25,minPct:0.53333},punchThrough:1.5,range:300,flags:[canHeadshot,canCrit]}",
        "Kuva Kohm, Fully Spooled: hitscan {ammoCost:4,spool:{shotsToMax:5,startRate:0.2,perShot:0.2},falloff:{start:13,end:26,minPct:0.1},punchThrough:1.5,range:300,flags:[canHeadshot,canCrit]}",
        "Lex, Normal Attack: hitscan {ammoCost:1,range:300,flags:[canHeadshot,canCrit]}",
        "Kuva Nukor, Normal Attack: continuous {ammoCost:0.5,beam:{rampStartPct:0.3,rampTime:0.6,decayDelay:0.8,decayTime:2,chain:{targets:2,range:9,share:0.5}},range:29,forcedProcs:[{status:microwave,count:1}],flags:[canHeadshot,canCrit,mergeMultishotHits]}",
        "Laetum, Normal Attack: projectile {ammoCost:1,projectileSpeed:100,gunCOMode:{partial:1},flags:[canHeadshot,canCrit]}",
        "Gram Prime, Normal Attack: hitscan {ammoCost:0,flags:[canHeadshot,canCrit]}",
        "Gram Prime, Heavy Attack: hitscan {ammoCost:0,chargeTime:1.1,afterCharge:fireDelay,forcedProcs:[{status:lifted,count:1}],flags:[canHeadshot,canCrit,heavy]}",
        "Gram Prime, Second Heavy Attack: hitscan {ammoCost:0,chargeTime:1.1,afterCharge:fireDelay,forcedProcs:[{status:knockdown,count:1}],flags:[canHeadshot,canCrit,heavy]}",
        "Gram Prime, Slide Attack: hitscan {ammoCost:0,comboPoints:2,flags:[canHeadshot,canCrit,slide]}",
        "Gram Prime, Slam Attack: aoe {ammoCost:0,aoe:{radius:8,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:knockback,count:1}],flags:[isAoE,canCrit,slam]}",
        "Gram Prime, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:9,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
        "Nikana Prime, Normal Attack: hitscan {ammoCost:0,flags:[canHeadshot,canCrit]}",
        "Nikana Prime, Heavy Attack: hitscan {ammoCost:0,chargeTime:0.5,afterCharge:fireDelay,forcedProcs:[{status:bleed,count:1}],flags:[canHeadshot,canCrit,heavy]}",
        "Nikana Prime, Second Heavy Attack: hitscan {ammoCost:0,chargeTime:0.5,afterCharge:fireDelay,forcedProcs:[{status:bleed,count:1}],flags:[canHeadshot,canCrit,heavy]}",
        "Nikana Prime, Slide Attack: hitscan {ammoCost:0,comboPoints:2,flags:[canHeadshot,canCrit,slide]}",
        "Nikana Prime, Slam Attack: aoe {ammoCost:0,aoe:{radius:6,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:knockback,count:1}],flags:[isAoE,canCrit,slam]}",
        "Nikana Prime, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:7,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
        "Orthos Prime, Normal Attack: hitscan {ammoCost:0,flags:[canHeadshot,canCrit]}",
        "Orthos Prime, Heavy Attack: hitscan {ammoCost:0,chargeTime:0.9,afterCharge:fireDelay,forcedProcs:[{status:knockdown,count:1}],flags:[canHeadshot,canCrit,heavy]}",
        "Orthos Prime, Second Heavy Attack: hitscan {ammoCost:0,chargeTime:0.9,afterCharge:fireDelay,forcedProcs:[{status:knockdown,count:1}],flags:[canHeadshot,canCrit,heavy]}",
        "Orthos Prime, Slide Attack: hitscan {ammoCost:0,comboPoints:2,flags:[canHeadshot,canCrit,slide]}",
        "Orthos Prime, Slam Attack: aoe {ammoCost:0,aoe:{radius:7,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:knockback,count:1}],flags:[isAoE,canCrit,slam]}",
        "Orthos Prime, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:8,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
        "Heat Dagger, Normal Attack: hitscan {ammoCost:0,flags:[canHeadshot,canCrit]}",
        "Heat Dagger, Heavy Attack: hitscan {ammoCost:0,chargeTime:0.4,afterCharge:fireDelay,forcedProcs:[{status:knockback,count:1},{status:bleed,count:1}],linkedAttacks:[heavy-second-hit],flags:[canHeadshot,canCrit,heavy]}",
        "Heat Dagger, Heavy Attack Second Hit: hitscan {ammoCost:0,flags:[canHeadshot,canCrit,heavy]}",
        "Heat Dagger, Second Heavy Attack: hitscan {ammoCost:0,chargeTime:0.4,afterCharge:fireDelay,forcedProcs:[{status:bleed,count:1}],linkedAttacks:[second-heavy-second-hit],flags:[canHeadshot,canCrit,heavy]}",
        "Heat Dagger, Second Heavy Attack Second Hit: hitscan {ammoCost:0,flags:[canHeadshot,canCrit,heavy]}",
        "Heat Dagger, Slide Attack: hitscan {ammoCost:0,comboPoints:2,flags:[canHeadshot,canCrit,slide]}",
        "Heat Dagger, Slam Attack: aoe {ammoCost:0,aoe:{radius:5,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:knockback,count:1},{status:ignite,count:1}],flags:[isAoE,canCrit,slam]}",
        "Heat Dagger, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:6,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
        "Innodem, Normal Attack: hitscan {ammoCost:0,flags:[canHeadshot,canCrit]}",
        "Innodem, Heavy Attack: hitscan {ammoCost:0,chargeTime:0.4,afterCharge:fireDelay,forcedProcs:[{status:knockback,count:1},{status:bleed,count:1}],linkedAttacks:[heavy-second-hit],flags:[canHeadshot,canCrit,heavy]}",
        "Innodem, Heavy Attack Second Hit: hitscan {ammoCost:0,flags:[canHeadshot,canCrit,heavy]}",
        "Innodem, Second Heavy Attack: hitscan {ammoCost:0,chargeTime:0.4,afterCharge:fireDelay,forcedProcs:[{status:bleed,count:1}],linkedAttacks:[second-heavy-second-hit],flags:[canHeadshot,canCrit,heavy]}",
        "Innodem, Second Heavy Attack Second Hit: hitscan {ammoCost:0,flags:[canHeadshot,canCrit,heavy]}",
        "Innodem, Slide Attack: hitscan {ammoCost:0,comboPoints:2,flags:[canHeadshot,canCrit,slide]}",
        "Innodem, Slam Attack: aoe {ammoCost:0,aoe:{radius:5,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:knockback,count:1}],flags:[isAoE,canCrit,slam]}",
        "Innodem, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:6,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
        "Glaive Prime, Normal Attack: hitscan {ammoCost:0,flags:[canHeadshot,canCrit]}",
        "Glaive Prime, Slide Attack: hitscan {ammoCost:0,comboPoints:2,flags:[canHeadshot,canCrit,slide]}",
        "Glaive Prime, Throw: projectile {ammoCost:0,bounces:3,comboPoints:4,range:50,projectileSpeed:40,forcedProcs:[{status:knockback,count:1},{status:bleed,count:1}],linkedAttacks:[throw-bounce-explosion,throw-recall-explosion],flags:[canHeadshot,canCrit]}",
        "Glaive Prime, Throw Bounce Explosion: aoe {ammoCost:0,aoe:{radius:4.8,centerPct:1,edgePct:0.6},flags:[isAoE,canCrit,bounce]}",
        "Glaive Prime, Throw Recall Explosion: aoe {ammoCost:0,aoe:{radius:4.8,centerPct:1,edgePct:1},forcedProcs:[{status:knockback,count:1},{status:bleed,count:1}],flags:[isAoE,canCrit,heavy]}",
        "Glaive Prime, Charged Throw: projectile {ammoCost:0,chargeTime:1.192,afterCharge:none,punchThrough:1,throughBodies:all,bounces:3,comboPoints:4,range:50,projectileSpeed:55,forcedProcs:[{status:knockback,count:1},{status:bleed,count:1}],linkedAttacks:[charged-throw-bounce-explosion,charged-throw-recall-explosion],flags:[canHeadshot,canCrit]}",
        "Glaive Prime, Charged Throw Bounce Explosion: aoe {ammoCost:0,chargeTime:1.192,afterCharge:none,aoe:{radius:4.8,centerPct:1,edgePct:0.6},flags:[isAoE,canCrit,bounce]}",
        "Glaive Prime, Charged Throw Recall Explosion: aoe {ammoCost:0,chargeTime:1.192,afterCharge:none,aoe:{radius:4.8,centerPct:1,edgePct:1},forcedProcs:[{status:knockback,count:1},{status:bleed,count:1}],flags:[isAoE,canCrit,heavy]}",
        "Glaive Prime, Slam Attack: aoe {ammoCost:0,aoe:{radius:5,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:knockback,count:1}],flags:[isAoE,canCrit,slam]}",
        "Glaive Prime, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:6,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
        "Exalted Umbra Blade, Normal Attack: hitscan {ammoCost:0,linkedAttacks:[wave],flags:[canHeadshot,canCrit]}",
        "Exalted Umbra Blade, Energy Wave: projectile {ammoCost:0,falloff:{start:0,end:75,minPct:0},punchThrough:40,width:3,rangePerEnemy:15,range:40,stanceWithin:5.5,projectileSpeed:15,flags:[canHeadshot,canCrit]}",
        "Exalted Umbra Blade, Heavy Attack: projectile {ammoCost:0,chargeTime:0.6,afterCharge:fireDelay,punchThrough:40,width:10,range:40,projectileSpeed:15,flags:[canHeadshot,canCrit,heavy]}",
        "Exalted Umbra Blade, Slide Attack: hitscan {ammoCost:0,comboPoints:2,linkedAttacks:[slide-wave],flags:[canHeadshot,canCrit,slide]}",
        "Exalted Umbra Blade, Slide Energy Wave: projectile {ammoCost:0,falloff:{start:0,end:75,minPct:0},punchThrough:40,width:3,rangePerEnemy:15,range:40,projectileSpeed:15,flags:[canHeadshot,canCrit]}",
        "Exalted Umbra Blade, Slam Attack: aoe {ammoCost:0,aoe:{radius:7,centerPct:1,edgePct:0.5,curve:linear},comboPoints:2,forcedProcs:[{status:ragdoll,count:1}],flags:[isAoE,canCrit,slam]}",
        "Exalted Umbra Blade, Heavy Slam Attack: aoe {ammoCost:0,aoe:{radius:8,centerPct:1,edgePct:0.7,curve:linear},forcedProcs:[{status:lifted,count:1}],flags:[isAoE,canCrit,heavy,slam]}",
      ]
    `);
  });

  it('carry what applies to the whole weapon', () => {
    expect(weapons.map(describeWhole)).toMatchInlineSnapshot(`
      [
        "braton | primary | rifle | ASSAULT_AMMO,COMPRESSION_ADDS | ",
        "soma-prime | primary | rifle | ASSAULT_AMMO | ",
        "tigris-prime | primary | shotgun | SINGLESHOT | ",
        "hek | primary | shotgun |  | ",
        "felarx | primary | shotgun | PROJECTILE | ",
        "phenmor | primary | rifle | ASSAULT_AMMO,PROJECTILE | ",
        "torid | primary | launcher | PROJECTILE,SINGLESHOT,AOE | ",
        "vectis | primary | sniper | SNIPER_AMMO,SINGLESHOT | 3x [{bucket:headshot.damage,op:STACKING_MULTIPLY,value:0.3,filter:{bodyPart:head}}],4.5x [{bucket:headshot.damage,op:STACKING_MULTIPLY,value:0.5,filter:{bodyPart:head}}]",
        "vectis-prime | primary | sniper | SNIPER_AMMO,SINGLESHOT | 3.5x [{bucket:headshot.damage,op:STACKING_MULTIPLY,value:0.4,filter:{bodyPart:head}}],6x [{bucket:headshot.damage,op:STACKING_MULTIPLY,value:0.6,filter:{bodyPart:head}}]",
        "paris | primary | bow | PROJECTILE | ",
        "burston | primary | rifle | ASSAULT_AMMO,COMPRESSION_ADDS | ",
        "amprex | primary | rifle | BEAM,ASSAULT_AMMO,AOE | ",
        "penta | primary | launcher | PROJECTILE,AOE,SINGLESHOT | ",
        "nagantaka-prime | primary | crossbow | PROJECTILE,ZHUGE,CROSSBOW | ",
        "kohm | primary | shotgun |  | ",
        "kuva-kohm | primary | shotgun |  | ",
        "lex | secondary | pistol |  | ",
        "kuva-nukor | secondary | pistol | BEAM | ",
        "laetum | secondary | pistol | PROJECTILE,AOE | ",
        "gram-prime | melee | heavy-blade | HEAVY_BLADE_STANCE | ",
        "nikana-prime | melee | nikana | NIKANAS_STANCE | ",
        "orthos-prime | melee | polearm | POLEARMS_STANCE | ",
        "heat-dagger | melee | dagger | DAGGERS_STANCE | ",
        "innodem | melee | dagger | DAGGERS_STANCE | ",
        "glaive-prime | melee | glaive | GLAIVES_STANCE | ",
        "exalted-umbra-blade | melee | exalted-weapon | POWER_WEAPON | ",
      ]
    `);
  });

  it('cover every trigger', () => {
    const triggers = attacks.map(({ trigger }) => trigger);
    expect(new Set(triggers)).toEqual(new Set(attackTriggerSchema.options));
  });

  it('cover every shot type', () => {
    const shots = attacks.map(({ shotType }) => shotType);
    expect(new Set(shots)).toEqual(new Set(['hitscan', 'projectile', 'aoe', 'continuous']));
  });

  it('come from the official wiki', () => {
    for (const { source } of weapons) expect(source).toMatch(/^https:\/\/wiki\.warframe\.com\/w\//);
  });

  it('have a progenitor weapon, a sniper and an explosion of its own', () => {
    expect(find('kuva-nukor').progenitor).toBeDefined();
    expect(find('kuva-nukor').maxRank).toBe(40);
    expect(find('vectis-prime').sniperCombo).toEqual({ minHits: 5, reset: 2 });
    expect(find('penta').attacks[0]?.linkedAttacks).toEqual(['grenade-detonation']);
  });

  it('have a damage type too small to survive quantization (T-2, T-14)', () => {
    const { damage } = must(find('nagantaka-prime').attacks[0], 'no attack');
    expect((damage.impact ?? 0) / sum(Object.values(damage))).toBeCloseTo(0.01, 12);
  });
});
