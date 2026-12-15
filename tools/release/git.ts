import { execFileSync } from 'node:child_process';

import { type Commit, commitOf } from './commits.ts';

const git = (...args: readonly string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** What changes the engine's numbers: its source, not its tests or the scenarios they share. */
export const ENGINE = [
  'packages/engine/src',
  ':(exclude,glob)packages/engine/src/**/*.test.ts',
  ':(exclude)packages/engine/src/testing',
];

/** The newest release tag HEAD has (`v0.2.0`), or undefined before the first release. */
export const lastTag = () => {
  const [newest = ''] = git('tag', '--list', 'v*', '--merged', 'HEAD', '--sort=-v:refname').split(
    '\n',
  );
  return newest === '' ? undefined : newest;
};

/** The commits since `tag` (all of them before the first release), newest first; under `paths` alone. */
export const commitsSince = (tag: string | undefined, paths: readonly string[] = []) =>
  git('log', '--format=%s', tag === undefined ? 'HEAD' : `${tag}..HEAD`, '--', ...paths)
    .split('\n')
    .map(commitOf)
    .filter((commit): commit is Commit => commit !== undefined);
