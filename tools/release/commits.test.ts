import { describe, expect, it } from 'vitest';

import { type Commit, commitOf, nextVersion } from './commits.ts';

const commit = (type: string, isBreaking = false): Commit => ({
  type,
  isBreaking,
  summary: 'do a thing',
  pr: undefined,
});

describe('commitOf', () => {
  it('reads a squash-merged subject', () => {
    expect(commitOf("fix(ABA-454): shorten the shot dialog's numbers (#520)")).toEqual({
      type: 'fix',
      isBreaking: false,
      summary: "shorten the shot dialog's numbers",
      pr: 520,
    });
  });

  it('reads a breaking change, a release and a subject without a pull request', () => {
    expect(commitOf('feat(ABA-14)!: rename the crit bucket')).toMatchObject({
      isBreaking: true,
      pr: undefined,
    });
    expect(commitOf('chore(release): 0.2.0 (#530)')).toMatchObject({ type: 'chore', pr: 530 });
    expect(commitOf('feat: scaffold')?.summary).toBe('scaffold');
  });

  it.each(['Merge branch main', 'bible.md: notes', ''])('skips "%s"', (subject) => {
    expect(commitOf(subject)).toBeUndefined();
  });
});

describe('nextVersion', () => {
  it.each([
    ['0.1.0', [commit('fix'), commit('test')], '0.1.1'],
    ['0.1.3', [commit('fix'), commit('feat')], '0.2.0'],
    ['0.1.3', [commit('fix', true)], '0.2.0'],
    ['1.4.2', [commit('feat'), commit('refactor', true)], '2.0.0'],
    ['1.4.2', [commit('feat')], '1.5.0'],
    ['1.4.2', [commit('docs')], '1.4.3'],
    ['0.0.0', [commit('feat')], '0.1.0'],
  ])('bumps %s to %s… as its commits ask', (version, commits, next) => {
    expect(nextVersion(version, commits)).toBe(next);
  });
});
