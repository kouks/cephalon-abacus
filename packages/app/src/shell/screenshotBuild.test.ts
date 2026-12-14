import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';

import { wordsOf } from '@/ocr/words';
import { cardWords, SICARUS_ARSENAL } from '@/testing/arsenal';
import { library, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/userRiven';

import { DEFAULT_BUILDS, withSlots } from './builds';
import { buildIn, importedBuild } from './screenshotBuild';

const [felarx, sicarus] = [weaponOf('felarx'), weaponOf('sicarus')];

const riven: Module = {
  ...felarxRiven,
  id: 'user:sicarus-cori-acriata',
  name: 'Sicarus Cori-acriata',
  compat: { slots: ['secondary'], classes: ['pistol'] },
};

const withRiven: Library = {
  ...library,
  modules: new Map([...library.modules, [riven.id, riven]]),
};

const summary = (read: ReturnType<typeof buildIn>) =>
  read.slots.map(({ slot, item, isExact }) => `${String(slot)} ${item.id}${isExact ? '' : ' ?'}`);

const SICARUS_SLOTS = [
  'galvanized-diffusion',
  'primed-target-cracker',
  'lethal-torrent',
  'creeping-bullseye',
  'accelerated-isotope',
  'primed-heated-charge',
  'magnetic-might',
];

describe('buildIn (ABA-109)', () => {
  it('puts the mods in their slots as the arsenal lays them out, names wrapped or misread', () => {
    expect(summary(buildIn(SICARUS_ARSENAL, library, sicarus))).toEqual([
      ...SICARUS_SLOTS.map((id, slot) => `${String(slot)} ${id}`),
      'exilus primed-steady-hands ?',
      'arcane cascadia-flare',
    ]);
  });

  it('reads a riven the player has saved, in its slot', () => {
    expect(summary(buildIn(SICARUS_ARSENAL, withRiven, sicarus)).slice(0, 2)).toEqual([
      '0 user:sicarus-cori-acriata',
      '1 galvanized-diffusion',
    ]);
  });

  it('takes the weapon a riven names, and keeps the build’s when it is its Prime', () => {
    expect(buildIn(SICARUS_ARSENAL, library, felarx).weapon).toEqual({
      item: sicarus,
      isExact: true,
    });
    expect(buildIn(SICARUS_ARSENAL, library, weaponOf('sicarus-prime')).weapon).toBeUndefined();
  });

  it('reads the weapon in the arsenal’s title, its tab run into it, not one PRIME is near (ABA-372)', () => {
    const box = (x0: number, x1: number) => ({ x0, y0: 10, x1, y1: 30 });
    const title = {
      bbox: box(0, 230),
      words: [
        { text: 'UPGRADES/AKARIUS', bbox: box(0, 160) },
        { text: 'PRIME', bbox: box(180, 230) },
      ],
    };
    const words = [
      ...wordsOf([{ paragraphs: [{ lines: [title] }] }]),
      ...cardWords('Hornet Strike', 150, 150),
    ];
    const read = buildIn(words, library, felarx);
    expect(read.weapon?.item.id).toBe('akarius-prime');
    expect(summary(read)).toEqual(['0 hornet-strike']);
  });

  it('leaves out the mods that don’t fit the weapon', () => {
    const words = [...cardWords('Galvanized Diffusion', 150, 150), ...cardWords('Blaze', 400, 150)];
    const read = buildIn(words, library, felarx);
    expect(summary(read)).toEqual(['0 blaze']);
    expect(read.unfit.map(({ id }) => id)).toEqual(['galvanized-diffusion']);
  });
});

describe('importedBuild', () => {
  const build = withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
    0: { moduleId: 'primed-ravage', rank: 3 },
  });

  it('puts every mod read in its slot at its max rank, in place of what was there', () => {
    const words = [...cardWords('Galvanized Hell', 150, 150), ...cardWords('Blaze', 400, 150)];
    const imported = importedBuild(build, buildIn(words, library, felarx), library);
    expect(imported.slots).toEqual({
      0: { moduleId: 'galvanized-hell', rank: 10 },
      1: { moduleId: 'blaze', rank: 3 },
    });
    expect(imported.build.weaponId).toBe('felarx');
  });

  it('changes the weapon to the one read', () => {
    const words = [...cardWords('Strun Prime', 600, 40), ...cardWords('Blaze', 150, 150)];
    const read = buildIn(words, library, felarx);
    const imported = importedBuild(build, read, library);
    expect([imported.build.weaponId, imported.name]).toEqual(['strun-prime', 'Strun Prime']);
    expect(imported.slots).toEqual({ 0: { moduleId: 'blaze', rank: 3 } });
  });
});
