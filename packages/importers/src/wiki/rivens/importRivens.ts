import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';
import { RIVEN_STATS } from '@abacus/data/riven/rivenStats';
import { SCHEMA_VERSION } from '@abacus/data/schema/envelope';
import type { RivenTrait } from '@abacus/data/schema/rivenTrait';

import { RIVEN_REVISION, wikiPage } from '../modules';

import type { TraitRow } from './traitTables';
import { traitRowsOf } from './traitTables';

/** The stats each row is, by its Effect: a row for a gun's stat and a melee weapon's is both, gun first. */
const TRAITS: Readonly<Record<string, readonly RivenStatId[]>> = {
  'Additional Combo Count Chance': ['comboChance'],
  'Chance to Gain Combo Count': ['comboGainChance'],
  'Ammo Maximum': ['ammoMax'],
  'Damage vs. Corpus': ['corpus'],
  'Damage vs. Grineer': ['grineer'],
  'Damage vs. Infested': ['infested'],
  'Cold Damage': ['cold'],
  'Combo Duration': ['comboDuration'],
  'Critical Chance / Critical Chance (x2 for Heavy Attacks)': ['critChance', 'critChanceHeavy'],
  'Critical Chance for Slide Attack': ['slideCritChance'],
  'Critical Damage': ['critDamage'],
  'Damage / Melee Damage': ['damage'],
  'Electricity Damage': ['electricity'],
  'Heat Damage': ['heat'],
  'Finisher Damage': ['finisherDamage'],
  'Fire Rate (x2 for Bows) / Attack Speed': ['fireRate', 'attackSpeed'],
  'Projectile Speed': ['projectileSpeed'],
  'Initial Combo': ['initialCombo'],
  'Impact Damage': ['impact'],
  'Magazine Capacity': ['magazine'],
  'Heavy Attack Efficiency': ['heavyEfficiency'],
  Multishot: ['multishot'],
  'Toxin Damage': ['toxin'],
  'Punch Through': ['punchThrough'],
  'Puncture Damage': ['puncture'],
  'Reload Speed': ['reloadSpeed'],
  Range: ['range'],
  'Slash Damage': ['slash'],
  'Status Chance': ['statusChance'],
  'Status Duration': ['statusDuration'],
  'Weapon Recoil': ['recoil'],
  Zoom: ['zoom'],
  'Ammo Efficiency': ['ammoEfficiency'],
  'Blast Damage': ['blast'],
  'Corrosive Damage': ['corrosive'],
  'Damage vs. Orokin': ['orokin'],
  'Damage vs. Scaldra': ['scaldra'],
  'Damage vs. Techrot': ['techrot'],
  'Gas Damage': ['gas'],
  'Heavy Attack Wind Up Speed': ['heavyWindUp'],
  'Magnetic Damage': ['magnetic'],
  'Melee Damage on Heavy Attack': ['heavyDamage'],
  'Parry Angle': ['parryAngle'],
  'Radiation Damage': ['radiation'],
  'Reload While Holstered': ['reloadWhileHolstered'],
  'Slam Attack Damage': ['slamDamage'],
  'Status Damage': ['statusDamage'],
  'Viral Damage': ['viral'],
  'Weak Point Damage': ['weakPointDamage'],
  'Weak Point Critical Chance': ['weakPointCritChance'],
};

export type RivenImport = { readonly source: string; readonly gameVersion: string };

/** The page at the revision read: each trait's `source`, and the file's. */
export const RIVEN_SOURCE = `https://wiki.warframe.com/w/${wikiPage('rivenMods')}?oldid=${String(RIVEN_REVISION)}`;

const isSpliced = (id: RivenStatId) => RIVEN_STATS[id].spliced === true;

/** A row's stats, or why it has none: no rule for its Effect, or not the table `RIVEN_STATS` has. */
const statsOf = (row: TraitRow): readonly RivenStatId[] | string => {
  const ids = TRAITS[row.effect];
  if (ids === undefined) return `${row.effect}: no stat has this Effect`;
  const astray = ids.filter((id) => isSpliced(id) !== row.spliced);
  return astray.length === 0 ? ids : `${row.effect}: ${astray.join(', ')} in the other table`;
};

/** A row of two stats rolls the first on guns and the second on melee weapons alone (ABA-469). */
const coefficientsOf = (row: TraitRow, place: number, of: number): RivenTrait['coefficients'] => {
  if (of === 1) return row.coefficients;
  const { melee, ...guns } = row.coefficients;
  if (place === 0) return guns;
  return melee === undefined ? {} : { melee };
};

type Placed = { readonly row: TraitRow; readonly place: number; readonly of: number };

const traitOf = (id: RivenStatId, { row, place, of }: Placed, gameVersion: string): RivenTrait => ({
  id,
  name: RIVEN_LABELS[id],
  source: RIVEN_SOURCE,
  gameVersion,
  ...(row.prefix === undefined ? {} : { prefix: row.prefix }),
  ...(row.suffix === undefined ? {} : { suffix: row.suffix }),
  coefficients: coefficientsOf(row, place, of),
});

/** The page's riven stats as library items (ABA-342), and a note for each row it can't place. */
export const importRivens = ({ source, gameVersion }: RivenImport) => {
  const rows = traitRowsOf(source).map((row) => ({ row, stats: statsOf(row) }));
  return {
    traits: rows.flatMap(({ row, stats }) =>
      typeof stats === 'string'
        ? []
        : stats.map((id, place) => traitOf(id, { row, place, of: stats.length }, gameVersion)),
    ),
    notes: rows.flatMap(({ stats }) => (typeof stats === 'string' ? [stats] : [])),
  };
};

/** `library/rivens.json`, as `data:rivens` writes it. */
export const rivensFile = (options: RivenImport) => {
  const { traits, notes } = importRivens(options);
  const file = {
    schemaVersion: SCHEMA_VERSION,
    gameVersion: options.gameVersion,
    source: RIVEN_SOURCE,
    items: traits,
  };
  return { file, notes };
};
