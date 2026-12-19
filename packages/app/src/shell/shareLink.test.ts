import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { DEFAULT_GRAPHS } from '@/sample/layout';
import { GROUP } from '@/testing/group';
import { comparing, comparingCarried } from '@/testing/comparing';
import { weaponOf } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { archiveTab } from './archive';
import { addBuild, DEFAULT_BUILDS, labelBuild, shownBuild, withShown, withSlots } from './builds';
import { formatTwoOf, shownOnly } from './linkFormat';
import { API_VERSION, besideKept, hashOf, linkOf } from './shareLink';
import { targetOf } from './targets';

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

/** A link as one made before format 2 was: all the builds, as JSON, deflated, in base64url. */
const formatOneHash = async (json: object) => {
  const stream = new CompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  void writer.write(new TextEncoder().encode(JSON.stringify(json))).then(() => writer.close());
  const bytes = new Uint8Array(await new Response(stream.readable).arrayBuffer());
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
};

/** The Felarx with Primed Point Blank and Blaze in its first slots, as a build screen makes it. */
const modded = labelBuild(
  {
    ...DEFAULT_BUILDS,
    builds: DEFAULT_BUILDS.builds.map((build) =>
      withSlots(build, {
        0: { moduleId: 'primed-point-blank', rank: 10 },
        1: { moduleId: 'blaze' },
      }),
    ),
  },
  '1',
  'Fire',
);

describe('a share link', () => {
  it('carries the build on screen alone, the target, run settings and graphs, in base64url (ABA-403)', async () => {
    const hash = await hashOf(two, GRAPHS);
    expect(hash).toMatch(/^[\w-]+$/);
    expect(await linkOf(`#${hash}`)).toEqual({
      apiVersion: API_VERSION,
      builds: shownOnly(two),
      graphs: GRAPHS,
      files: [],
    });
    expect(shownOnly(two).builds.map(({ name, label }) => `${name} ${label ?? ''}`)).toEqual([
      'Braton Viral',
    ]);
  });

  it('leaves out the modules its slots give again, and what is as the defaults are (ABA-403)', async () => {
    expect(formatTwoOf(DEFAULT_BUILDS, DEFAULT_GRAPHS)).toEqual({ format: 2 });
    expect(formatTwoOf(modded, DEFAULT_GRAPHS)).toEqual({
      format: 2,
      build: {
        label: 'Fire',
        slots: { 0: { moduleId: 'primed-point-blank', rank: 10 }, 1: { moduleId: 'blaze' } },
      },
    });
    expect((await linkOf(await hashOf(modded, DEFAULT_GRAPHS)))?.builds).toEqual(modded);
  });

  it('carries on a comparison its builds, and opens on them, compared as they were (ABA-417)', async () => {
    const link = await linkOf(await hashOf(comparing, GRAPHS));
    expect(link?.builds).toEqual(comparingCarried);
    expect(link?.builds.selected).toBe('c3');
  });

  it('carries a tab’s battle group (ABA-593)', async () => {
    const target = { ...targetOf(two.shared), group: GROUP };
    const grouped = withShown(two, { ...shownBuild(two), target });
    const link = await linkOf(await hashOf(grouped, GRAPHS));
    expect(link?.builds.shared.group).toEqual(GROUP);
    const opened = besideKept(DEFAULT_BUILDS, must(link, 'The link').builds);
    expect(shownBuild(opened).target?.group).toEqual(GROUP);
    expect(opened.shared).not.toHaveProperty('group');
  });

  it('opens a link made before format 2, every build in it (ABA-403)', async () => {
    const hash = await formatOneHash({ apiVersion: 5, builds: two, graphs: GRAPHS, files: {} });
    expect(await linkOf(hash)).toEqual({ apiVersion: 5, builds: two, graphs: GRAPHS, files: [] });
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

  it('are compared, numbered on, where it opens on a comparison, the baseline with them (ABA-417)', () => {
    const opened = besideKept({ ...DEFAULT_BUILDS, nextId: 4 }, comparingCarried);
    expect(opened.builds.map(({ id }) => id)).toEqual(['1', '4', '5']);
    expect(opened).toMatchObject({
      selected: 'c6',
      nextId: 7,
      comparisons: [{ id: 'c6', compared: { colours: { 4: 0, 5: 1 }, baseline: '5' } }],
    });
    expect(besideKept(DEFAULT_BUILDS, two)).not.toHaveProperty('comparisons');
  });

  it('keeps the comparisons kept, after which a link’s come (ABA-486), and is the link’s alone with none kept', () => {
    const opened = besideKept(comparing, comparingCarried);
    expect(opened.comparisons?.map(({ id }) => id)).toEqual(['c4', 'c7']);
    expect(opened.selected).toBe('c7');
    expect(besideKept(comparing, two).comparisons).toEqual(comparing.comparisons);
    expect(besideKept(undefined, two)).toBe(two);
  });

  it('give its tabs the link’s target, the player’s tabs keeping theirs (ABA-585)', () => {
    const lancer = { ...comparingCarried.shared, distance: 30, mode: 'expected' } as const;
    const opened = besideKept(DEFAULT_BUILDS, { ...comparingCarried, shared: lancer });
    expect(opened.builds.map(({ target }) => target?.distance)).toEqual([undefined, 30, 30]);
    expect(opened.comparisons?.[0]?.target?.distance).toBe(30);
    expect(opened.shared).toEqual({ ...lancer, distance: DEFAULT_BUILDS.shared.distance });
  });

  it('keeps the player’s archive, a link’s builds and comparison shown before it (ABA-490)', () => {
    const archived = archiveTab(archiveTab(comparing, '1'), 'c4');
    const opened = besideKept(archived, comparingCarried);
    expect(opened.builds.map(({ id }) => id)).toEqual(['2', '3', '5', '6', '1']);
    expect(opened.comparisons?.map(({ id }) => id)).toEqual(['c7', 'c4']);
    expect(opened.archived).toEqual(['1', 'c4']);
  });
});
