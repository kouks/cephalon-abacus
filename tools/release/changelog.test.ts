import { describe, expect, it } from 'vitest';

import { entryOf, notesOf, withEntry } from './changelog.ts';
import { commitOf } from './commits.ts';

const commits = [
  'fix(ABA-454): shorten the dialog’s numbers (#520)',
  'test(ABA-453): settle tau (#516)',
  'feat(ABA-396): alternate the heavy attacks (#511)',
  'feat(ABA-12)!: drop old links (#400)',
  'perf(ABA-9): cache the buckets',
].flatMap((subject) => commitOf(subject) ?? []);

const release = { version: '0.2.0', date: '2026-12-20', engine: '0.1.1', game: '44.1.4.1' };

describe('entryOf', () => {
  it('lists what a player can notice, by kind, each linking its pull request', () => {
    expect(entryOf({ ...release, commits })).toBe(`## 0.2.0 – 2026-12-20

Engine 0.1.1 · Game 44.1.4.1

### Breaking

- Drop old links ([#400](https://github.com/kouks/cephalon-abacus/pull/400))

### Added

- Alternate the heavy attacks ([#511](https://github.com/kouks/cephalon-abacus/pull/511))

### Fixed

- Shorten the dialog’s numbers ([#520](https://github.com/kouks/cephalon-abacus/pull/520))

### Faster

- Cache the buckets
`);
  });

  it('says so where nothing a player can notice changed', () => {
    expect(entryOf({ ...release, commits: commits.filter(({ type }) => type === 'test') })).toMatch(
      /No change a player would notice\.\n$/,
    );
  });
});

describe('withEntry', () => {
  const first = entryOf({ ...release, version: '0.1.0', commits });
  const second = entryOf({ ...release, commits });

  it('starts a changelog with its head, then puts each entry first', () => {
    const started = withEntry(undefined, first);
    expect(started).toMatch(/^# Changelog\n[\s\S]*\n\n## 0\.1\.0 – /);
    const next = withEntry(started, second);
    expect(next.indexOf('## 0.2.0')).toBeLessThan(next.indexOf('## 0.1.0'));
    expect(next).toContain(`\n${second}\n## 0.1.0`);
  });

  it('gives back each entry for its release, without its heading', () => {
    const changelog = withEntry(withEntry(undefined, first), second);
    expect(notesOf(changelog, '0.2.0')).toBe(second.slice(second.indexOf('\n')).trim());
    expect(notesOf(changelog, '0.1.0')).toBe(first.slice(first.indexOf('\n')).trim());
    expect(notesOf(changelog, '0.3.0')).toBeUndefined();
  });
});
