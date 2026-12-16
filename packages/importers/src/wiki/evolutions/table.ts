import type { Cell } from './wikitext';
import { cellsOf, plainOf, spanOf } from './wikitext';

/** A variant's values for the placeholders of a choice's lines: X = 24, Y = 30. */
type Values = Readonly<Record<string, string>>;

export type EvolutionChoice = {
  readonly tier: number;
  readonly name: string;
  /** Its lines as the page writes them, a variant's values in place of X and Y. */
  readonly lines: readonly string[];
  /** Each variant's values, in the order of the table's variants. */
  readonly values: readonly Values[];
};

/** A page's Evolutions table: its weapons, the form's lines, and each choice from tier 2 on. */
export type EvolutionTable = {
  readonly variants: readonly string[];
  /** Tier 1's lines, the form itself: a melee Genesis's bonuses while it is on (ABA-481). */
  readonly form: readonly string[];
  readonly choices: readonly EvolutionChoice[];
};

const valuesOf = (cell: Cell): Values =>
  Object.fromEntries(
    // A key may be written in lower case: Obex's "x = 50".
    [...cell.content.matchAll(/\b([A-Za-z])\s*=\s*([^<\n]+)/g)].map(([, key = '', value = '']) => [
      key.toUpperCase(),
      plainOf(value),
    ]),
  );

/** The cells after a choice's name and lines, one a variant or one spanning several. */
const variantValues = (cells: readonly Cell[], count: number): readonly Values[] =>
  cells.flatMap((cell) => Array<Values>(spanOf(cell)).fill(valuesOf(cell))).slice(0, count);

const linesOf = ({ content }: Cell): readonly string[] => {
  const bullets = content.split('\n').filter((line) => line.startsWith('*'));
  const lines = bullets.length > 0 ? bullets.map((line) => line.replace(/^\*+/, '')) : [content];
  return lines.map(plainOf).filter((line) => line !== '');
};

const choiceOf = (tier: number, row: string, count: number): EvolutionChoice | undefined => {
  const [name, lines, ...rest] = cellsOf(row);
  if (name === undefined || lines === undefined) return undefined;
  return {
    tier,
    name: plainOf(name.content),
    lines: linesOf(lines),
    values: variantValues(rest, count),
  };
};

const tierIn = (row: string): number | undefined => {
  const found = /^!.*EVO\s*(\d+)/.exec(row)?.[1];
  return found === undefined ? undefined : Number(found);
};

/** The table's rows: a tier's first opens with its `! EVO2` header. */
const rowsIn = (page: string): readonly string[] => {
  const [, after = ''] = page.split(/==+ *Evolutions *==+/);
  const [table = ''] = after.split('\n|}');
  return table.split(/\n\|-[^\S\n]*(?=\n)/).map((row) => row.trim());
};

/**
 * A page's Evolutions table (ABA-260): the variants its header names (or the page's own weapon,
 * where it names none: Onos), the form's lines (tier 1), and each choice from tier 2 on.
 */
export const evolutionTableOf = (page: string, weapon: string): EvolutionTable => {
  const rows = rowsIn(page);
  const first = rows.findIndex((row) => tierIn(row) !== undefined);
  const header = rows.slice(0, first).join('\n');
  const named = [...header.matchAll(/\{\{Weapon\|([^|}]+)/g)].map(([, name = '']) => name);
  const variants = named.length > 0 ? named : [weapon];
  const count = named.length;
  let tier = 0;
  const all = rows.slice(first).flatMap((row) => {
    tier = tierIn(row) ?? tier;
    const isChoice = row.startsWith('|') || tierIn(row) !== undefined;
    const choice = isChoice && tier > 0 ? choiceOf(tier, row, count) : undefined;
    return choice === undefined ? [] : [choice];
  });
  const form = all.filter((choice) => choice.tier === 1).flatMap(({ lines }) => lines);
  return { variants, form, choices: all.filter((choice) => choice.tier > 1) };
};

/** A choice's lines for one variant of the table, its values in place. */
export const linesFor = (choice: EvolutionChoice, variant: number): readonly string[] => {
  const values = choice.values[variant] ?? {};
  // A key may stand against its unit ("+Yx"), and a value may bring that unit too ("Y = 0.6x").
  const filled = (line: string) => line.replace(/\b([A-Z])(?=x?\b)/g, (key) => values[key] ?? key);
  return choice.lines.map((line) => filled(line).replace(/(\d)([%x])\2/g, '$1$2'));
};
