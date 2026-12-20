import { describe, expect, it } from 'vitest';

import type { LibraryFile } from '@abacus/data/load/readItems';

import { simulateNow } from '@/engine/evaluateNow';
import { addBuild, type Builds, DEFAULT_BUILDS, labelBuild, withSlots } from '@/shell/builds';
import { addComparison } from '@/shell/comparisons';
import { hashOf } from '@/shell/shareLink';
import { scenarioOf } from '@/shell/sharedWrites';
import { GROUP } from '@/testing/group';
import { weaponOf } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { featuredBuildOf, featuredFightOf } from './featuredRead';

const SITE = 'https://abacus.idalon.com/share#';

/** The Felarx, labelled, with a riven of the user's, then an empty slot, then Galvanized Hell. */
const felarx = labelBuild(
  {
    ...DEFAULT_BUILDS,
    builds: DEFAULT_BUILDS.builds.map((build) =>
      withSlots(build, {
        0: { moduleId: felarxRiven.id, rank: 8 },
        2: { moduleId: 'galvanized-hell', rank: 10 },
      }),
    ),
  },
  '1',
  'Viral crit',
);

const RIVEN = [userModules(felarxRiven)];

const linkTo = async (builds: Builds, files: readonly LibraryFile[] = RIVEN) =>
  `${SITE}${await hashOf(builds, [], files)}`;

describe('a featured link (ABA-497)', () => {
  it('is read into its one build, the scenario the build screen fights, and its riven', async () => {
    const read = await featuredFightOf(await linkTo(felarx), 0);
    expect(read.build.label).toBe('Viral crit');
    expect(read.scenario).toEqual(scenarioOf(felarx.shared, read.build.build, read.library));
    expect(read.library.modules.get(felarxRiven.id)?.name).toBe(felarxRiven.name);
  });

  it('is kept as its card shows it: its name, target, numbers and eight slots', async () => {
    const read = await featuredFightOf(await linkTo(felarx), 0);
    const kept = featuredBuildOf(read, simulateNow({ ...read.scenario, runs: 2 }, read.library));
    expect(kept).toMatchObject({ name: 'Felarx', label: 'Viral crit', hash: read.hash });
    expect(kept.target).toBe('Clem · level 9,999 · Steel Path');
    expect(kept.group).toBeUndefined();
    expect(kept.dps).toMatch(/^\d{1,3}(,\d{3})*$/);
    expect(kept.mods).toEqual([
      { name: felarxRiven.name, material: 'riven' },
      null,
      { name: 'Galvanized Hell', material: 'galvanized' },
      ...Array<null>(5).fill(null),
    ]);
  });

  it('keeps a battle group’s formation and make-up, and its time to clear (ABA-611)', async () => {
    const level = { id: 'lancer', level: 5, steelPath: false, modifiers: [] };
    const shared = { ...felarx.shared, enemy: level, group: GROUP };
    const read = await featuredFightOf(await linkTo({ ...felarx, shared }), 0);
    const fight = simulateNow({ ...read.scenario, runs: 2 }, read.library);
    const kept = featuredBuildOf(read, fight);
    expect(kept.target).toBe('18 enemies · Hallway · level 5');
    expect(kept.group).toEqual({
      formation: 'hallway',
      makeUp: [
        { role: 'eximus', words: '2 Eximus' },
        { role: 'heavy', words: '5 heavy' },
        { role: 'fodder', words: '11 others' },
      ],
    });
    expect(kept.timeToKill).toMatch(/^\d+(\.\d+)? s$/);
  });

  it('fails, named by its place and how it starts, where it can’t be read', async () => {
    await expect(featuredFightOf(`${SITE}garbage`, 1)).rejects.toThrow(
      'Featured link 2 (https://abacus.idalon.com/share#garbage…) can’t be read',
    );
  });

  it('fails where it isn’t fought in Monte Carlo', async () => {
    const expected = { ...felarx, shared: { ...felarx.shared, mode: 'expected' as const } };
    await expect(featuredFightOf(await linkTo(expected), 0)).rejects.toThrow(
      /^Featured link 1 \(.+\) isn’t fought in Monte Carlo$/,
    );
  });

  it('fails where it uses what the library lacks', async () => {
    await expect(featuredFightOf(await linkTo(felarx, []), 0)).rejects.toThrow(
      /uses what the library lacks: user:felarx-critatis$/,
    );
  });

  it('fails where it carries builds compared, not one', async () => {
    const both = addBuild(felarx, weaponOf('braton'));
    const compared = addComparison(
      both,
      both.builds.map(({ id }) => id),
    );
    await expect(featuredFightOf(await linkTo(compared), 0)).rejects.toThrow(
      /carries 2 builds, not one$/,
    );
  });
});
