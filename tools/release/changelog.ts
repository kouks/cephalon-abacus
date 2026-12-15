import type { Commit } from './commits.ts';

const REPO = 'https://github.com/kouks/cephalon-abacus';

const HEAD = `# Changelog

Every release of Cephalon Abacus, newest first: the app's version, the engine's, and the game version
the library targets. \`pnpm release:prepare\` writes each entry from main's commits.
`;

/** The changes a player can notice, by kind; a breaking change of any type goes first. */
const SECTIONS: readonly (readonly [string, (commit: Commit) => boolean])[] = [
  ['Breaking', ({ isBreaking }) => isBreaking],
  ['Added', ({ type, isBreaking }) => !isBreaking && type === 'feat'],
  ['Fixed', ({ type, isBreaking }) => !isBreaking && type === 'fix'],
  ['Faster', ({ type, isBreaking }) => !isBreaking && type === 'perf'],
];

const lineOf = ({ summary, pr }: Commit) => {
  const link = pr === undefined ? '' : ` ([#${String(pr)}](${REPO}/pull/${String(pr)}))`;
  return `- ${summary.charAt(0).toUpperCase()}${summary.slice(1)}${link}`;
};

export type Release = {
  readonly version: string;
  /** 2026-12-20. */
  readonly date: string;
  readonly engine: string;
  readonly game: string;
  /** Newest first, as `git log` gives them. */
  readonly commits: readonly Commit[];
};

/** A release's entry: its version and date, the engine and game versions, and its changes by kind. */
export const entryOf = ({ version, date, engine, game, commits }: Release) => {
  const sections = SECTIONS.map(([title, isIn]) => [title, commits.filter(isIn)] as const)
    .filter(([, listed]) => listed.length > 0)
    .map(([title, listed]) => `### ${title}\n\n${listed.map(lineOf).join('\n')}\n`);
  const body = sections.length > 0 ? sections.join('\n') : 'No change a player would notice.\n';
  return `## ${version} – ${date}\n\nEngine ${engine} · Game ${game}\n\n${body}`;
};

/** The changelog with `entry` first, under its head; a new one where there is none yet. */
export const withEntry = (changelog: string | undefined, entry: string) => {
  const text = changelog ?? HEAD;
  const at = text.indexOf('\n## ');
  if (at === -1) return `${text.trimEnd()}\n\n${entry}`;
  return `${text.slice(0, at + 1)}${entry}\n${text.slice(at + 1)}`;
};

/** A version's entry without its heading, for its GitHub release, or undefined if it has none. */
export const notesOf = (changelog: string, version: string) => {
  const start = changelog.indexOf(`\n## ${version} `);
  if (start === -1) return undefined;
  const body = changelog.indexOf('\n', start + 1);
  const end = changelog.indexOf('\n## ', body);
  return changelog.slice(body, end === -1 ? undefined : end).trim();
};
