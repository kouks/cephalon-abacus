import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { catalogOf } from './conditionOverload/catalog';
import { correctionsFileSchema } from './corrections';
import { evolutionPagesIn } from './evolutions/evolutions';
import { GUN_MODULES, WIKI_MODULES } from './modules';
import { gunOf } from './gun';
import { importGuns } from './importGuns';
import { luaModule } from './lua';
import { meleeOf } from './melee';
import { overridesFileSchema } from './overrides';
import { tablesIn } from './read';
import { weaponFiles } from './weaponFiles';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const itemsOf = (file: string): readonly Record<string, unknown>[] =>
  (JSON.parse(read(`packages/data/library/${file}`)) as { items: Record<string, unknown>[] }).items;

/** The status each damage type procs, from the library's damageTypes.json. */
const procs = new Map(
  itemsOf('damageTypes.json').flatMap(({ id, proc }) =>
    typeof proc === 'string' ? [[String(id), proc] as const] : [],
  ),
);

const { corrections } = correctionsFileSchema.parse(
  JSON.parse(read('packages/importers/overrides/wikiCorrections.json')),
);

const conditionOverload = catalogOf(read('packages/importers/wiki/conditionOverload.wiki'));
const evolutions = evolutionPagesIn(read);

const overridesIn = (file: string) =>
  overridesFileSchema.parse(JSON.parse(read(`packages/importers/overrides/${file}`))).overrides;

/** The library's weapons of some slots. */
const libraryOf = (slots: readonly string[]) =>
  slots.flatMap((slot) => itemsOf(`weapons/${slot}.json`));

const SETS = [
  {
    title: 'guns (ABA-155)',
    modules: GUN_MODULES,
    slots: ['primary', 'secondary'],
    file: 'weapons.json',
    mapOf: gunOf,
    least: 200,
    // Overrides place Bubonico's Main-fire and Alt-fire, Cedo's, Cernos Prime's, Cinta's, Fulmin's,
    // Harpak's, Javlok's (ABA-457), Stahlta's, Tenet Ferrox's, Tenet Plinx's and Vadarya Prime's
    // strikes (ABA-464), and those of ABA-436's guns but Trumna's Alt-fire. Glaxion Vandal's beam
    // AoE and Zenith's disk are attacks the library lacks; Proboscis Cernos's two are N/A on AoE
    // attacks, as their absence says; the rest are on firing modes left out (ABA-289).
    unplaced: [
      'Basmu: Main-fire: no attack matches',
      'Bubonico: Main-fire: no attack matches',
      'Bubonico: Alt-fire: no attack matches',
      'Buzlok: Alt-fire: no attack matches',
      'Cedo: Alt-fire: no attack matches',
      'Cedo Prime: Alt-fire: no attack matches',
      'Cernos Prime: Charged Attack: no attack matches',
      'Cinta: Uncharged Attack: no attack matches',
      'Ferrox: Hitscan AoE Direct: no attack matches',
      'Fulmin: Semi-Mode: no attack matches',
      'Glaxion Vandal: Normal Attack Hitscan AoE: no attack matches',
      'Harpak: Alt-fire: no attack matches',
      'Javlok: Main-fire: no attack matches',
      'Kuva Zarr: Cannon Child Bomb: no attack matches',
      'Opticor: Charged Hitscan Direct Hit Radial Attack: no attack matches',
      'Opticor Vandal: Charged Hitscan Radial Attack: no attack matches',
      'Paracyst: Alt-fire: no attack matches',
      'Phantasma: Alt-fire Child Bomb: no attack matches',
      'Phantasma Prime: Alt-fire Child Bomb: no attack matches',
      'Proboscis Cernos: Radial attack: no attack matches',
      'Proboscis Cernos: Tendrils: no attack matches',
      'Scourge: Throw: no attack matches',
      'Scourge Prime: Throw: no attack matches',
      'Stahlta: Main-fire: no attack matches',
      'Tenet Ferrox: Hitscan AoE Direct: no attack matches',
      'Trumna: Main-fire Hitscan Radial Attack: no attack matches',
      'Trumna: Alt-fire: no attack matches',
      'Vadarya Prime: Primary Fire Lightning Strikes: no attack matches',
      'Zarr: Cannon Child Bomb: no attack matches',
      'Zenith: Alt-fire Disk Bonk: no attack matches',
      'Azima: Alt-Fire Turret Bullets: no attack matches',
      'Tenet Plinx: Alt Fire Impact: no attack matches',
    ],
  },
  {
    title: 'melee weapons (ABA-156)',
    modules: ['melee'],
    slots: ['melee'],
    file: 'melee.json',
    mapOf: meleeOf,
    least: 200,
    // Destreza's Spectral Rapiers are attacks the library lacks; the rest are on attacks left out,
    // heavy attacks and alt attacks with no rule (ABA-289).
    unplaced: [
      'Argo & Vel: Thrown Glaive: no attack matches',
      'Arum Spinosa: Heavy Attack 1 Daggers: no attack matches',
      'Arum Spinosa: Heavy Attack 2 Daggers: no attack matches',
      'Corufell: Heavy Attack Projectile: no attack matches',
      'Destreza: Spectral Rapiers: no attack matches',
      'Destreza Prime: Spectral Rapiers: no attack matches',
      'Edun: Heavy Attack Projectile: no attack matches',
      'Nepheri: Neutral Combo Fireball: no attack matches',
      'Quassus Prime: Heavy Attack 1 Daggers: no attack matches',
      'Quassus Prime: Heavy Attack 2 Daggers: no attack matches',
      'Stropha: Heavy Attack Projectile: no attack matches',
      'Syam: Heavy Attack Wave 1: no attack matches',
      'Syam: Heavy Attack Wave 2: no attack matches',
      'Tenet Agendus: Heavy Attack Wave 1: Multiplying at 20%',
      'Tenet Agendus: Heavy Attack Wave 2: Multiplying at 20%',
      'Tenet Grigori: Energy Disk: no attack matches',
      'Verdilac: Energy Wave: no attack matches',
      'Zenistar: Heavy Disc: no attack matches',
    ],
  },
] as const;

describe.each(SETS)('the wiki’s $title, imported', (set) => {
  const { modules, slots, file, mapOf, least, unplaced } = set;
  const overrides = overridesIn(file);
  const imported = importGuns({
    sources: modules.map((name) => read(`packages/importers/wiki/${name}.lua`)),
    gameVersion: '44.1.4.1',
    procs,
    overrides,
    corrections,
    conditionOverload,
    evolutions,
    mapOf,
  });

  it.each(libraryOf(slots).map((weapon) => [weapon['id'], weapon] as const))(
    'imports %s as the library has it, with its overrides',
    (id, weapon) => {
      const found = imported.weapons.find((each) => each.id === id);
      const notes = imported.notes.filter((note) => note.weapon === weapon['name']);
      expect(found, JSON.stringify(notes)).toEqual(weapon);
    },
  );

  it('maps every weapon, or says why not', () => {
    const entries = modules.flatMap((name) =>
      tablesIn(luaModule(read(`packages/importers/wiki/${name}.lua`))),
    );
    const failed = new Set(
      imported.notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
    );
    expect(imported.weapons.length + failed.size).toBe(entries.length);
    expect(imported.weapons.length).toBeGreaterThan(least);
  });

  it('places every row of the Condition Overload catalog on a library weapon but those reviewed', () => {
    const names = libraryOf(slots).map((weapon) => weapon['name']);
    const notes = imported.notes.filter(
      ({ weapon, field }) => field === 'conditionOverload' && names.includes(weapon),
    );
    const words = notes.map(({ weapon, value }) => `${weapon}: ${String(JSON.parse(value))}`);
    expect(words).toEqual(unplaced);
  });

  it('has no override for a weapon or an attack the wiki doesn’t have', () => {
    const ids = imported.weapons.map(({ id }) => id);
    expect(overrides.filter(({ weapon }) => !ids.includes(weapon))).toEqual([]);
    expect(imported.notes.filter(({ field }) => field === 'override')).toEqual([]);
  });
});

describe('the library’s weapon files (ABA-158)', () => {
  it('are what data:weapons writes: every weapon mapped in full, and the seed weapons', () => {
    const files = weaponFiles({
      modules: Object.fromEntries(
        WIKI_MODULES.map((name) => [name, read(`packages/importers/wiki/${name}.lua`)]),
      ) as Record<(typeof WIKI_MODULES)[number], string>,
      overrides: { guns: overridesIn('weapons.json'), melee: overridesIn('melee.json') },
      corrections,
      conditionOverload,
      evolutions,
      procs,
      gameVersion: '44.1.4.1',
    });
    for (const name of WIKI_MODULES) {
      expect(files[name]).toEqual(JSON.parse(read(`packages/data/library/weapons/${name}.json`)));
    }
  });

  it('give every weapon its family, so a riven fits its weapon and its variants alone (ABA-364)', () => {
    const without = libraryOf(['primary', 'secondary', 'melee']).filter(({ family }) => !family);
    // Exalted guns the wiki gives none, which "Riven Mods are not generated for" (ABA-435).
    expect(without.map(({ name }) => name)).toEqual(['Lizzie', 'Neutralizer', 'Glory', 'Noctua']);
  });
});
