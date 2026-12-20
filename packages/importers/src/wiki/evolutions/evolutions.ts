import { EVOLUTION_PAGES } from '../modules';
import type { Mapped } from '../overrides';
import { slugOf } from '../read';
import { effectsOf, readLines, refillsOf } from './lines';
import { FORM } from './rules';
import type { EvolutionChoice, EvolutionTable } from './table';
import { evolutionTableOf, linesFor } from './table';

/** A page that lists evolutions: the file it is saved as (`braton`), its title, and its table. */
export type EvolutionPage = {
  readonly key: string;
  readonly page: string;
  readonly table: EvolutionTable;
};

/**
 * Every saved page's table, read from `packages/importers/wiki/evolutions/`. A table that names no
 * weapon is its page's: the Onos's, or a Genesis's weapon (Hate's, ABA-481).
 */
export const evolutionPagesIn = (read: (file: string) => string): readonly EvolutionPage[] =>
  Object.entries(EVOLUTION_PAGES).map(([key, page]) => ({
    key,
    page,
    table: evolutionTableOf(
      read(`packages/importers/wiki/evolutions/${key}.wiki`),
      page.replaceAll('_', ' ').replace(/ Incarnon Genesis$/, ''),
    ),
  }));

type Context = { readonly page: EvolutionPage; readonly variant: number; readonly weapon: Mapped };
type Fields = Readonly<Record<string, unknown>>;

const IN_FORM = { trigger: 'incarnonFormActive', target: 'self' };

/** Its page's notes: "Bonus base damage does not function" (ABA-481). */
const NO_EFFECT: ReadonlySet<string> = new Set(['obex-armored-finisher']);

/** A melee form swings the weapon's own attacks, so "in Incarnon Form" is while it is on. */
const inMeleeForm = (effect: Fields): Fields => {
  const { filter, ...rest } = effect;
  return filter === FORM ? { ...rest, condition: IN_FORM } : effect;
};

const effectsFor = (id: string, lines: readonly string[], { weapon }: Context) => {
  if (NO_EFFECT.has(id)) return [];
  return weapon['slot'] === 'melee' ? effectsOf(lines).map(inMeleeForm) : effectsOf(lines);
};

const moduleOf = (choice: EvolutionChoice, context: Context, version: string) => {
  const { page, variant, weapon } = context;
  const lines = linesFor(choice, variant);
  const id = `${page.key}-${slugOf(choice.name)}`;
  return {
    id,
    name: choice.name,
    source: `https://wiki.warframe.com/w/${page.page}`,
    gameVersion: version,
    kind: 'evolution',
    description: lines,
    compat: { slots: [weapon['slot']] },
    effects: effectsFor(id, lines, context),
    ...refillsOf(lines),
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

/** A melee Genesis's form's bonuses, its tier 1 lines, as the weapon's passives in it (ABA-481). */
const formBonusesOf = ({ page, weapon }: Context) => {
  const bonuses = weapon['slot'] === 'melee' ? effectsOf(page.table.form) : [];
  if (bonuses.length === 0) return {};
  const passives = weapon['innatePassives'];
  const own: readonly unknown[] = Array.isArray(passives) ? passives : [];
  return {
    innatePassives: [...own, ...bonuses.map((bonus) => ({ ...bonus, condition: IN_FORM }))],
  };
};

/**
 * A weapon's form with the evolutions its page lists (ABA-260): its Genesis's, as its variant has
 * them, or its own, and a melee form's bonuses. An override that gives them still wins (Torid's).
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
  const evolutions = tiersOf(context, gameVersion);
  return { ...weapon, incarnon: { ...incarnon, evolutions }, ...formBonusesOf(context) };
};

/** What `data:weapons` says it left out of the pages' evolutions, a sentence a line (ABA-484). */
export const evolutionsLeftOut = (pages: readonly EvolutionPage[]): readonly string[] =>
  pages.flatMap(({ key, table }) =>
    table.choices.flatMap((choice) =>
      readLines(linesFor(choice, 0)).leftOut.map(
        ({ text, reason }) => `${key}-${slugOf(choice.name)}: ${text} (${reason})`,
      ),
    ),
  );
