/**
 * The Enemy Body Parts page's tables (ABA-162): a row a unit, its general parts, weak points and
 * other parts, each "Name (Nx)", with `*` for no headcrit and `†` for not a headshot. A footnote
 * mark, a part with no multiplier, or a damage reduction in the unit's cell is a note.
 */
import { slugOf } from '../read';

export type TablePart = {
  readonly id: string;
  readonly multiplier: number;
  readonly countsAs?: readonly ('head' | 'weakPoint')[];
  readonly headcrit?: number;
};

/** A unit's parts as the table gives them, or what it says that has no rule. */
export type TableRow = {
  readonly parts: readonly TablePart[];
  readonly problems: readonly string[];
};

const PART = /^([^(¹²³⁴⁵⁶*†]+?)\s*([¹²³⁴⁵⁶]*)\s*\(([\d.]+)x\)\s*([*†¹²³⁴⁵⁶]*)$/;
const FOOTNOTE = /[¹²³⁴⁵⁶]/;

type Column = 'general' | 'weak' | 'other';

const partOf = (column: Column, [, name = '', , multiplier = '', marks = '']: RegExpExecArray) => {
  const part = { id: slugOf(name), multiplier: Number(multiplier) };
  if (column !== 'weak') return part;
  const head = marks.includes('†') ? [] : (['head'] as const);
  return {
    ...part,
    countsAs: [...head, 'weakPoint' as const],
    ...(marks.includes('*') ? {} : { headcrit: 2 }),
  };
};

/** A cell's parts, and each piece it has no rule for. */
const cellOf = (cell: string, column: Column) =>
  cell
    .split(/<br\s*\/?>/)
    .map((piece) => piece.trim())
    .filter((piece) => piece !== '')
    .map((piece) => {
      const match = PART.exec(piece);
      return match === null || FOOTNOTE.test(piece) ? piece : partOf(column, match);
    });

/** The body is 1x, and a general part at 1x is the body; one named Body sets its multiplier. */
const bodyOf = (general: readonly TablePart[]): TablePart[] => {
  const body = general.find(({ id }) => id === 'body')?.multiplier ?? 1;
  return [
    { id: 'body', multiplier: body },
    ...general.filter(({ id, multiplier }) => id !== 'body' && multiplier !== 1),
  ];
};

const isPart = (part: string | TablePart): part is TablePart => typeof part !== 'string';

const rowOf = (cells: readonly string[]): TableRow => {
  const [unit = '', general = '', weak = '', other = ''] = cells;
  const read = [cellOf(general, 'general'), cellOf(weak, 'weak'), cellOf(other, 'other')];
  const [first = [], ...rest] = read.map((each) => each.filter(isPart));
  const problems = read.flat().filter((part) => typeof part === 'string');
  const reduced = unit.includes('Damage Reduction') ? ['a damage reduction of its own'] : [];
  return { parts: [...bodyOf(first), ...rest.flat()], problems: [...reduced, ...problems] };
};

/** Every unit the tables list, by each name in its cell: variants share their row. */
export const bodyPartsTable = (wikitext: string): ReadonlyMap<string, TableRow> =>
  new Map(
    wikitext
      .split('\n')
      .filter((line) => /^\|\s*\{\{E\|/.test(line))
      .flatMap((line) => {
        const cells = line.replace(/^\|/, '').split('||');
        const names = [...(cells[0] ?? '').matchAll(/\{\{E\|([^|}]+)/g)].map(([, name]) => name);
        const row = rowOf(cells);
        return names.flatMap((name) => (name === undefined ? [] : [[name, row] as const]));
      }),
  );
