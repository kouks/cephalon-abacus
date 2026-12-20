/**
 * The Attack Catalog of the wiki's Condition Overload (Mechanic) page (ABA-261): the attacks that
 * take Condition Overload's bonuses other than added in full, a table for each kind of weapon. An
 * attack it doesn't list adds them in full, as the page says.
 */

/** How an attack takes the bonuses, as an attack's `gunCOMode` says it. */
export type GunCOMode =
  'multiplicative' | 'none' | { readonly partial: number } | { readonly multiplicative: number };

export type CatalogRow = {
  /** The weapons it names: a family's variants share a row ("Braton/Mk1/Prime/Vandal"). */
  readonly weapons: readonly string[];
  /** The attack in the page's words: "Normal Attack", "Incarnon Form Radial Attack". */
  readonly attack: string;
  /** Projectile, Hitscan or AoE, where the table says. */
  readonly kind?: string;
  /** How it takes the bonuses, or why the row can't say. */
  readonly mode: GunCOMode | { readonly problem: string };
};

const COLUMNS = {
  weapon: 'Weapon',
  attack: 'Attack Name',
  share: 'CO Damage Bonus Relative To Base Damage',
  behaviour: 'Math/Behavior Type',
} as const;

const KIND_COLUMNS = ['Projectile Type', 'Attack Type'];

/** The first share in a cell: "100% or 81%" is the attack's without the evolution that raises it. */
const shareIn = (cell: string): number | undefined => {
  const found = /([\d.]+)%/.exec(cell)?.[1];
  return found === undefined ? undefined : Number(found) / 100;
};

/**
 * The page's behaviour and share as a mode: Multiplying (whole or at a share), N/A, or Adding at a share, given even in
 * full, as an AoE attack takes none unless the page lists it.
 */
export const modeOf = (behaviour: string, cell: string): CatalogRow['mode'] => {
  const share = shareIn(cell);
  if (behaviour === 'N/A' || behaviour === 'Does not apply') return 'none';
  if (share === undefined) return { problem: `${behaviour} at ${cell}` };
  if (behaviour === 'Multiplying')
    return share === 1 ? 'multiplicative' : { multiplicative: share };
  if (behaviour === 'Adding') return { partial: share };
  return { problem: `${behaviour} at ${cell}` };
};

/** Each weapon a cell names, or none where it qualifies them: a kitgun's grip, "(Tremor)". */
const weaponsIn = (cell: string): readonly string[] => {
  const names = [...cell.matchAll(/\{\{Weapon\|([^|}]+)[^}]*\}\}/g)].map(([, name = '']) => name);
  const rest = cell
    .replaceAll(/\{\{Weapon\|[^}]*\}\}/g, '')
    .replaceAll('/', '')
    .trim();
  return rest === '' ? names : [];
};

/** A row's cells, written one a line or several on one, joined by `||`. */
const cellsOf = (row: string) =>
  row
    .slice(1)
    .replaceAll('\n|', '||')
    .split('||')
    .map((cell) => cell.trim());

type Columns = Readonly<Record<keyof typeof COLUMNS, number>> & { readonly kind: number };

const columnsOf = (header: string): Columns | undefined => {
  const names = header
    .slice(1)
    .split('!!')
    .map((name) => name.trim());
  const at = (name: string) => names.indexOf(name);
  const found = Object.entries(COLUMNS).map(([key, name]) => [key, at(name)] as const);
  if (found.some(([, index]) => index < 0)) return undefined;
  const kind = Math.max(...KIND_COLUMNS.map(at));
  return { ...(Object.fromEntries(found) as Record<keyof typeof COLUMNS, number>), kind };
};

const rowOf = (cells: readonly string[], columns: Columns): CatalogRow => {
  const cell = (index: number) => cells[index] ?? '';
  return {
    weapons: weaponsIn(cell(columns.weapon)),
    attack: cell(columns.attack),
    ...(columns.kind >= 0 && { kind: cell(columns.kind) }),
    mode: modeOf(cell(columns.behaviour), cell(columns.share)),
  };
};

/** One table's rows; none for a table of another shape (the stances' combos). */
const rowsOf = (table: string): readonly CatalogRow[] => {
  const [, ...rows] = table.split('\n|-\n');
  const header = rows.find((row) => row.startsWith('!'));
  const columns = header === undefined ? undefined : columnsOf(header);
  if (columns === undefined) return [];
  return rows
    .filter((row) => row.startsWith('|'))
    .map((row) => rowOf(cellsOf(row), columns))
    .filter(({ weapons }) => weapons.length > 0);
};

/** Every row of the page's Attack Catalog that names weapons. */
export const catalogOf = (page: string): readonly CatalogRow[] => {
  const [, after = ''] = page.split('==Attack Catalog==');
  const [section = ''] = after.split(/\n==[^=]/);
  return section
    .split('\n{|')
    .slice(1)
    .flatMap((table) => rowsOf(table.split('\n|}')[0] ?? ''));
};
