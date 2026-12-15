/**
 * `pnpm release:prepare [--version X.Y.Z]`: from the commits since the last tag, the next app and
 * engine versions, set in their package.json, and the release's entry, first in CHANGELOG.md. The app's
 * version comes from all of them, the engine's from those that touch its source alone, and stays
 * where none do. `--version` sets the app's: 1.0.0 at launch.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { entryOf, withEntry } from './changelog.ts';
import { nextVersion } from './commits.ts';
import { commitsSince, ENGINE, lastTag } from './git.ts';

const APP = 'packages/app/package.json';
const ENGINE_PACKAGE = 'packages/engine/package.json';
const LIBRARY = 'packages/data/library/weapons/primary.json';
const CHANGELOG = 'CHANGELOG.md';
const SEMVER = /^\d+\.\d+\.\d+$/;

type Versioned = { readonly version: string } & Record<string, unknown>;

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Versioned;

const write = (file: string, version: string) => {
  writeFileSync(file, `${JSON.stringify({ ...read(file), version }, null, 2)}\n`);
};

const { values } = parseArgs({ options: { version: { type: 'string' } } });
if (values.version !== undefined && !SEMVER.test(values.version)) {
  throw new Error(`--version ${values.version} is not X.Y.Z.`);
}

const tag = lastTag();
const commits = commitsSince(tag);
const engineCommits = commitsSince(tag, ENGINE);
const engine = read(ENGINE_PACKAGE).version;
const release = {
  version: values.version ?? nextVersion(read(APP).version, commits),
  date: new Date().toISOString().slice(0, 10),
  engine: engineCommits.length === 0 ? engine : nextVersion(engine, engineCommits),
  game: read(LIBRARY)['gameVersion'] as string,
  commits,
};

write(APP, release.version);
write(ENGINE_PACKAGE, release.engine);
const changelog = existsSync(CHANGELOG) ? readFileSync(CHANGELOG, 'utf8') : undefined;
writeFileSync(CHANGELOG, withEntry(changelog, entryOf(release)));
console.log(
  `${release.version}: engine ${release.engine}, game ${release.game}, ${String(commits.length)} commits since ${tag ?? 'the start'}.`,
);
