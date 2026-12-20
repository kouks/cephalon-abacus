import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { FEATURED_LINKS } from '@/landing/featuredLinks';
import type { Builds } from '@/shell/builds';
import { addComparison } from '@/shell/comparisons';
import { comparedOnly } from '@/shell/linkFormat';
import { hashOf, type Link, linkOf } from '@/shell/shareLink';
import { library } from '@/testing/library';
import { filesIn, itemsIn, mergedFiles } from '@/user/userFiles';

const read = async (hash: string) => must(await linkOf(hash, library), `The link ${hash}`);

const hashIn = (link: string) => link.slice(link.indexOf('#') + 1);

const featured = await Promise.all(FEATURED_LINKS.map((link) => read(hashIn(link))));

const packedOf = ({ graphs = [], ...link }: Link) => hashOf({ ...link, graphs }, library);

/** What a link carries, but for the version a riven was checked on: its weapon's, made again. */
const sameOf = ({ files, ...link }: Link) => ({
  ...link,
  rivens: itemsIn(files).map((item) => ({ ...(item as object), gameVersion: '' })),
});

/** The featured builds on one comparison, with everyone's rivens. */
const compared = (): Link => {
  const first = must(featured[0], 'A featured link');
  const builds = featured.map((link, at) => ({
    ...must(link.builds.builds[0], 'Its build'),
    id: String(at + 1),
  }));
  const all: Builds = { ...first.builds, builds, nextId: builds.length + 1 };
  const shown = addComparison(
    all,
    builds.map(({ id }) => id),
  );
  const comparison = must(shown.comparisons?.[0], 'The comparison');
  return {
    ...first,
    builds: comparedOnly(shown, comparison),
    files: featured.reduce<Link['files']>((files, link) => mergedFiles(files, link.files), []),
  };
};

describe('a packed link (ABA-617)', () => {
  it.each(featured.map((link) => [link.builds.builds[0]?.name, link] as const))(
    'opens the %s as it was, its riven from its stats',
    async (_, link) => {
      expect(sameOf(await read(packedOf(link)))).toEqual(sameOf(link));
    },
  );

  it('averages under 260 characters for a full build', () => {
    const lengths = featured.map((link) => packedOf(link).length);
    expect(lengths.reduce((sum, each) => sum + each, 0) / lengths.length).toBeLessThan(260);
  });

  it('fits a comparison of five full builds in half a Discord message', async () => {
    const link = compared();
    const hash = packedOf(link);
    expect(hash.length).toBeLessThan(1000);
    expect(sameOf(await read(hash))).toEqual(sameOf(link));
  });

  it('carries whole an item of the user’s that stats don’t make again', async () => {
    const link = must(featured[0], 'A featured link');
    const riven = { ...(itemsIn(link.files)[0] as object), name: 'A name of my own' };
    const text = JSON.stringify({ 'user/mods/mods.json': { items: [riven] } });
    const files = filesIn(text);
    if (typeof files === 'string') throw new Error(files);
    expect((await read(packedOf({ ...link, files }))).files).toEqual(files);
  });

  // The Akarius as first shared in this format: it must open for good, so never write it again to pass.
  it('opens a link shared when the format was new', async () => {
    const link = await read(
      '3.w4y-RiUA5MnaqZKp2riSkhrdgfIablBGFORMATYIXKLhkEs-oXH4qAAABXE1BraxdZSBI_KgVdhWNQjqi2vdbZ0QFW345UAyxuIRAL-9hEATNzzEB0EAVEAWEAXEAZEA6EAnxIHkL5Ng5mI5U8YSgAIqYWI8ckwoMVhdXHYrS3K0uSjoYhYpVsYVg8twiJKlYoomGQyMNBmZpWY-MIW0MdnBAUGBwgJCg8QC9hQ',
    );
    const build = must(link.builds.builds[0], 'Its build');
    expect(build).toMatchObject({ name: 'Akarius Prime', label: 'Viral, Heat' });
    expect(Object.values(build.slots).map((each) => [each?.moduleId, each?.rank])).toEqual([
      ['user:riven-e82e1de3', 8],
      ['primed-fulmination', 10],
      ['primed-target-cracker', 10],
      ['hornet-strike', 10],
      ['galvanized-diffusion', 10],
      ['frostbite', 3],
      ['primed-heated-charge', 10],
      ['primed-quickdraw', 10],
      ['secondary-enervate', 5],
    ]);
    expect(link.builds.shared).toMatchObject({
      enemy: { id: 'kuva-heavy-gunner-eximus', level: 120, steelPath: true },
      runs: 20,
      group: { formation: 'packs', count: 18, targeting: { rule: 'value' }, retarget: 0.5 },
    });
    expect(itemsIn(link.files)).toMatchObject([
      {
        name: 'Akarius Parci-toxitis',
        polarity: 'madurai',
        description: [
          '+109.8% Toxin',
          '+109.1% Critical Damage',
          '+55.7% Ammo Efficiency',
          'x0.6 Damage to Corpus',
        ],
      },
    ]);
  });
});
