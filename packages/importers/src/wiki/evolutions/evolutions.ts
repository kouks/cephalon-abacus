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

const by =
  (bucket: string, op = 'STACKING_MULTIPLY') =>
  (value: unknown) => ({ bucket, op, value });

/** The lines a bucket says exactly, unconditional; the rest are the description alone. */
const RULES: readonly (readonly [RegExp, (value: number) => Fields])[] = [
  [/^\+(\d+)% Reload Speed\.?$/, by('reload')],
  [/^\+(\d+)% Projectile Speed\.?$/, by('projectileSpeed')],
  [/^\+(\d+)% Fire Rate\.?$/, by('fireRate')],
  [/^\+(\d+)% Multishot\.?$/, by('multishot')],
  [/^\+(\d+)% Headshot Damage\.?$/, by('headshot.damage')],
  [/^Headshots Build \+(\d+)% more Incarnon Transmutation charge\.?$/, by('incarnon.charge')],
  [/^([+-]\d+)% Critical Chance\.?$/, by('crit.chanceFlat', 'ADD')],
  [/^([+-]\d+)% Status Chance\.?$/, by('status.chanceFlat', 'ADD')],
  [
    /^\+(\d+)% Direct Damage per Status Type affecting the target\.?$/,
    (value) => by('damage.conditionOverload')({ value, times: ['statusType'] }),
  ],
];

const effectOf = (line: string): readonly Fields[] =>
  RULES.flatMap(([rule, effect]) => {
    const found = rule.exec(line)?.[1];
    return found === undefined ? [] : [effect(Number(found) / 100)];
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
