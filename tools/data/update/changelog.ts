import type { Entry, FieldChange, LibraryDiff } from './libraryDiff.ts';

/** A golden fixture: its name (`T-44-overguard-break`) and its JSON. */
export type Fixture = { readonly name: string; readonly text: string };

/** The reference files every scenario reads: a change to them touches every fixture. */
const REFERENCE = new Set(['damageTypes', 'buckets', 'factions', 'scaling', 'statuses']);

/** What no scenario reads: the riven stats, whose ids ("heat") a fixture names as damage types. */
const UNREAD = new Set(['rivens']);

const stringsOf = (value: unknown, found: Set<string>): Set<string> => {
  if (typeof value === 'string') found.add(value);
  else if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) stringsOf(child, found);
  }
  return found;
};

/**
 * The fixtures a change touches, each with the items it names that changed or went: every fixture
 * for a reference file, and otherwise those that name the item's id (ABA-47).
 */
export const fixturesTouched = (diff: LibraryDiff, fixtures: readonly Fixture[]) => {
  const items = [...diff.changed, ...diff.removed].filter(({ kind }) => !UNREAD.has(kind));
  return fixtures.flatMap(({ name, text }) => {
    const named = stringsOf(JSON.parse(text), new Set());
    const touching = items.filter(({ kind, id }) => REFERENCE.has(kind) || named.has(id));
    return touching.length === 0 ? [] : [{ name, ids: [...new Set(touching.map(({ id }) => id))] }];
  });
};

const titleOf = ({ kind, id, name }: Entry) => `**${name}** (${kind}/${id})`;

const fieldLine = ({ path, before, after }: FieldChange) => `  - ${path}: ${before} → ${after}`;

const section = (heading: string, lines: readonly string[]) =>
  lines.length === 0 ? [] : [`## ${heading}`, '', ...lines, ''];

export type Changelog = {
  readonly version: string;
  /** The game versions the library was at before. */
  readonly from: readonly string[];
  readonly diff: LibraryDiff;
  readonly fixtures: readonly Fixture[];
};

/** `CHANGELOG/<version>.md`: what the update changed, and the in-game tests to ask for again. */
export const changelogOf = ({ version, from, diff, fixtures }: Changelog): string => {
  const { added, removed, changed } = diff;
  const counts = `${added.length} added, ${removed.length} removed, ${changed.length} changed`;
  const touched = fixturesTouched(diff, fixtures).map(
    ({ name, ids }) => `- ${name}: ${ids.join(', ')}`,
  );
  return [
    `# The library at ${version}`,
    '',
    `From ${from.join(', ')}: ${counts}.`,
    '',
    ...section('Golden fixtures to test again', touched),
    ...section(
      'Added',
      added.map((entry) => `- ${titleOf(entry)}`),
    ),
    ...section(
      'Removed',
      removed.map((entry) => `- ${titleOf(entry)}`),
    ),
    ...section(
      'Changed',
      changed.flatMap((entry) => [`- ${titleOf(entry)}`, ...entry.fields.map(fieldLine)]),
    ),
  ].join('\n');
};
