import { EVOLUTION_PAGES } from '../modules';
import type { Mapped } from '../overrides';
import { slugOf } from '../read';
import type { EvolutionChoice, EvolutionTable } from './table';
import { evolutionTableOf, linesFor } from './table';

type Fields = Readonly<Record<string, unknown>>;

/** A page that lists evolutions: the file it is saved as (`braton`), its title, and its table. */
export type EvolutionPage = {
  readonly key: string;
  readonly page: string;
  readonly table: EvolutionTable;
};

/** Every saved page's table, read from `packages/importers/wiki/evolutions/`. */
export const evolutionPagesIn = (read: (file: string) => string): readonly EvolutionPage[] =>
  Object.entries(EVOLUTION_PAGES).map(([key, page]) => ({
    key,
    page,
    table: evolutionTableOf(
      read(`packages/importers/wiki/evolutions/${key}.wiki`),
      page.replaceAll('_', ' '),
    ),
  }));

type Rule = {
  readonly op?: string;
  /** What the line's number is over: 100 for a percentage, 1 for a flat amount. */
  readonly per?: number;
  readonly filter?: Fields;
};

const by =
  (bucket: string, { op = 'STACKING_MULTIPLY', per = 100, filter }: Rule = {}) =>
  (value: number) => ({ bucket, op, value: value / per, ...(filter ? { filter } : {}) });

/** "Increase Base …" adds to the base, before mods multiply it (the wiki's Incarnon page, 31.5.7). */
const base = (bucket: string, per = 100, filter?: Fields) =>
  by(`base.${bucket}`, { op: 'ADD', per, ...(filter ? { filter } : {}) });

/** A native Incarnon's plain "+10% Critical Chance": "added after mods as a flat value" (ABA-421). */
const flat = (bucket: string) => by(bucket, { op: 'ADD' });

const FORM = { attackTags: ['incarnon'] };
/** A line's words, its number as `#`: "+20", "-10" or "0.4". */
const said = (words: string) =>
  new RegExp(`^${words.replace('#', String.raw`([+-]?\d+(?:\.\d+)?)`)}\\.?$`);

/**
 * The lines a bucket says exactly, unconditional; the rest are the description alone. A base stat
 * set "to" a value, or by a share of another, or for a while, has no rule (ABA-277).
 */
const RULES: readonly (readonly [RegExp, (value: number) => Fields])[] = [
  [said('#% Reload Speed'), by('reload')],
  [
    said('#% Magazine Reloaded(?:/s| per second) when Holstered'),
    by('holsterReload', { op: 'ADD' }),
  ],
  [said('#% Projectile Speed'), by('projectileSpeed')],
  [said('#% Fire Rate'), by('fireRate')],
  [said('#% Multishot'), by('multishot')],
  [said('#% Headshot Damage'), by('headshot.damage')],
  [said('Headshots Build #% more Incarnon Transmutation charge'), by('incarnon.charge')],
  [said('Increase Base Damage by #'), base('damage', 1)],
  [said('Increase Base Critical Chance by #%'), base('critChance')],
  [said('Increase Base Critical Damage Multiplier by #x'), base('critMultiplier', 1)],
  [said('Increase Base Status(?: Chance)? by #%'), base('statusChance')],
  [
    said('Increase Base Status(?: Chance)? by #% for Incarnon Form'),
    base('statusChance', 100, FORM),
  ],
  // Sybaris's: the form takes it twice, as the wiki's Incarnon page's patch notes say it should.
  [said('Increase Base Status Chance by #% Effect doubles in Incarnon Form'), base('statusChance')],
  [
    said('Increase Base Status Chance by #% Effect doubles in Incarnon Form'),
    base('statusChance', 100, FORM),
  ],
  [said('Increase Base Magazine Capacity by #'), base('magazine', 1)],
  [said('# Base Magazine Capacity'), base('magazine', 1)],
  [said('Increase Base Ammo Capacity by #'), base('ammoMax', 1)],
  [said('# Base Multishot'), base('multishot', 1)],
  [said('#% Critical Chance'), flat('crit.chanceFlat')],
  [said('#% Status Chance'), flat('status.chanceFlat')],
  [
    said('#% Direct Damage per Status Type affecting the target'),
    (value) => ({
      bucket: 'damage.conditionOverload',
      op: 'STACKING_MULTIPLY',
      value: { value: value / 100, times: ['statusType'] },
    }),
  ],
];

const effectOf = (text: string): readonly Fields[] =>
  RULES.flatMap(([rule, effect]) => {
    const found = rule.exec(text)?.[1];
    return found === undefined ? [] : [effect(Number(found))];
  });

/** Each line's effect, up to one that ends in a condition ("With Dread and Hate equipped:"). */
export const effectsOf = (lines: readonly string[]): readonly Fields[] => {
  const until = lines.findIndex((line) => line.endsWith(':'));
  return lines.slice(0, until < 0 ? lines.length : until).flatMap(effectOf);
};

type Context = { readonly page: EvolutionPage; readonly variant: number; readonly weapon: Mapped };

const moduleOf = (choice: EvolutionChoice, { page, variant, weapon }: Context, version: string) => {
  const lines = linesFor(choice, variant);
  return {
    id: `${page.key}-${slugOf(choice.name)}`,
    name: choice.name,
    source: `https://wiki.warframe.com/w/${page.page}`,
    gameVersion: version,
    kind: 'evolution',
    description: lines,
    compat: { slots: [weapon['slot']] },
    effects: effectsOf(lines),
  };
};

const tiersOf = (context: Context, version: string) => {
  const { choices } = context.page.table;
  return [...new Set(choices.map(({ tier }) => tier))].map((tier) => ({
    tier,
    choices: choices
      .filter((choice) => choice.tier === tier)
      .map((choice) => moduleOf(choice, context, version)),
  }));
};

/**
 * A gun's form with the evolutions its page lists (ABA-260): its Genesis's, as its variant has
 * them, or its own. An override that gives them still wins (Torid's).
 */
export const withListedEvolutions = (
  weapon: Mapped,
  pages: readonly EvolutionPage[],
  gameVersion: string,
): Mapped => {
  const incarnon = weapon['incarnon'];
  const name = String(weapon['name']);
  const page = pages.find(({ table }) => table.variants.includes(name));
  if (typeof incarnon !== 'object' || incarnon === null || page === undefined) return weapon;
  const context = { page, variant: page.table.variants.indexOf(name), weapon };
  return { ...weapon, incarnon: { ...incarnon, evolutions: tiersOf(context, gameVersion) } };
};
