import type { RivenStatId, Shown } from './rivenStats';
import { RIVEN_STATS } from './rivenStats';

/** Each stat as a riven's card names it (the wiki's Riven Mods page). */
export const RIVEN_LABELS: Readonly<Record<RivenStatId, string>> = {
  damage: 'Damage',
  multishot: 'Multishot',
  critChance: 'Critical Chance',
  critChanceHeavy: 'Critical Chance (x2 for Heavy Attacks)',
  critDamage: 'Critical Damage',
  statusChance: 'Status Chance',
  statusDuration: 'Status Duration',
  fireRate: 'Fire Rate',
  attackSpeed: 'Attack Speed',
  reloadSpeed: 'Reload Speed',
  magazine: 'Magazine Capacity',
  ammoMax: 'Ammo Maximum',
  projectileSpeed: 'Projectile Speed',
  impact: 'Impact',
  puncture: 'Puncture',
  slash: 'Slash',
  heat: 'Heat',
  cold: 'Cold',
  electricity: 'Electricity',
  toxin: 'Toxin',
  grineer: 'Damage to Grineer',
  corpus: 'Damage to Corpus',
  infested: 'Damage to Infested',
  punchThrough: 'Punch Through',
  range: 'Range',
  comboDuration: 'Combo Duration',
  initialCombo: 'Initial Combo',
  heavyEfficiency: 'Heavy Attack Efficiency',
  comboChance: 'Additional Combo Count Chance',
  comboGainChance: 'Chance to Gain Combo Count',
  slideCritChance: 'Critical Chance on Slide Attack',
  finisherDamage: 'Finisher Damage',
  recoil: 'Weapon Recoil',
  zoom: 'Zoom',
  blast: 'Blast',
  corrosive: 'Corrosive',
  gas: 'Gas',
  magnetic: 'Magnetic',
  radiation: 'Radiation',
  viral: 'Viral',
  orokin: 'Damage to Orokin',
  scaldra: 'Damage to Scaldra',
  techrot: 'Damage to Techrot',
  statusDamage: 'Status Damage',
  weakPointDamage: 'Weak Point Damage',
  weakPointCritChance: 'Weak Point Critical Chance',
  ammoEfficiency: 'Ammo Efficiency',
  heavyWindUp: 'Heavy Attack Wind Up Speed',
  reloadWhileHolstered: 'Reload Speed While Holstered',
  heavyDamage: 'Heavy Attack Damage',
  slamDamage: 'Slam Damage',
  parryAngle: 'Parry Angle',
};

/** What an amount is in, as the card writes it after the number: 2.7m, 8.2s. */
export const AMOUNT_UNITS: Readonly<Partial<Record<RivenStatId, string>>> = {
  punchThrough: 'm',
  range: 'm',
  comboDuration: 's',
};

const signed = (value: number) => `${value < 0 ? '' : '+'}${String(value)}`;
const round = (value: number, places: number) => Number(value.toFixed(places));

const LINES: Readonly<Record<Shown, (shown: number, stat: RivenStatId) => string>> = {
  percent: (shown, stat) => `${signed(round(shown, 1))}% ${RIVEN_LABELS[stat]}`,
  multiplier: (shown, stat) => `x${String(round(shown, 2))} ${RIVEN_LABELS[stat]}`,
  amount: (shown, stat) =>
    `${signed(round(shown, 1))}${AMOUNT_UNITS[stat] ?? ''} ${RIVEN_LABELS[stat]}`,
};

/** A stat's line on the card, as the game would show it: "+136.7% Multishot", "x1.46 Damage to Grineer". */
export const lineOf = (stat: RivenStatId, shown: number) =>
  LINES[RIVEN_STATS[stat].shown](shown, stat);
