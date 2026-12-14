import { describe, expect, it } from 'vitest';

import { DEFAULT_GRAPHS } from '@/sample/layout';
import { weaponOf } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { COMPARE } from './buildTabs';
import { addBuild, DEFAULT_BUILDS, labelBuild } from './builds';
import { API_VERSION, besideKept, hashOf, linkOf } from './shareLink';

/** A Felarx and a labelled Braton, the Braton on screen, in expected value. */
const two = labelBuild(
  addBuild(
    { ...DEFAULT_BUILDS, shared: { ...DEFAULT_BUILDS.shared, mode: 'expected' } },
    weaponOf('braton'),
  ),
  '2',
  'Viral',
);

const GRAPHS = [{ id: 'mine', title: 'Mine', series: ['health'] as const }];

describe('a share link', () => {
  it('carries the builds, target, run settings and graphs, in base64url', async () => {
    const hash = await hashOf(two, GRAPHS);
    expect(hash).toMatch(/^[\w-]+$/);
    expect(await linkOf(`#${hash}`)).toEqual({
      apiVersion: API_VERSION,
      builds: two,
      graphs: GRAPHS,
      files: [],
    });
  });

  it('carries the user’s items its builds use, a riven, as they were (ABA-286)', async () => {
    const files = [userModules(felarxRiven)];
    expect((await linkOf(await hashOf(two, GRAPHS, files)))?.files).toEqual(files);
  });

  it('is shorter than the JSON it carries', async () => {
    const hash = await hashOf(two, DEFAULT_GRAPHS);
    expect(hash.length).toBeLessThan(JSON.stringify({ two, DEFAULT_GRAPHS }).length);
  });

  it.each([
    ['nothing', ''],
    ['what isn’t base64', '#%%%'],
    ['a link cut short', 'cut'],
  ])('reads as nothing from %s', async (_, hash) => {
    const whole = await hashOf(two, GRAPHS);
    expect(await linkOf(hash === 'cut' ? whole.slice(0, whole.length / 2) : hash)).toBeUndefined();
  });

  it('keeps the player’s graphs where the link’s can’t be read', async () => {
    const hash = await hashOf(two, [{ id: 'odd' }] as never);
    expect((await linkOf(hash))?.graphs).toBeUndefined();
  });
});

describe('a link’s builds beside those kept', () => {
  it('come after them, numbered on, its build on screen and its target the fight’s', () => {
    const kept = { ...DEFAULT_BUILDS, nextId: 4 };
    const opened = besideKept(kept, two);
    expect(opened.builds.map(({ id, name, label }) => [id, name, label ?? ''])).toEqual([
      ['1', 'Felarx', ''],
      ['4', 'Felarx', ''],
      ['5', 'Braton', 'Viral'],
    ]);
    expect(opened).toMatchObject({ selected: '5', nextId: 6, shared: two.shared });
  });

  it('compare them all where it compared, and are the link’s alone with none kept', () => {
    expect(besideKept(DEFAULT_BUILDS, { ...two, selected: COMPARE }).selected).toBe(COMPARE);
    expect(besideKept(undefined, two)).toBe(two);
  });
});
