import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';

import { wordsOf } from '@/ocr/words';
import { cardWords, SICARUS_ARSENAL } from '@/testing/arsenal';
import { FELARX_SHOT, PRAEDOS_SHOT } from '@/testing/arsenalShots';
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
    const read = buildIn(SICARUS_ARSENAL, library, sicarus);
    expect(read.riven).toBe(0);
    expect(summary(read)).toEqual([
      ...SICARUS_SLOTS.map((id, slot) => `${String(slot + 1)} ${id}`),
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
    expect(buildIn(SICARUS_ARSENAL, library, felarx).weapon).toMatchObject({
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

describe('a player’s screenshots (ABA-354)', () => {
  it('keeps the slot of a riven not saved, and reads a gun’s exilus under its arcane', () => {
    const read = buildIn(FELARX_SHOT, library, sicarus);
    expect([read.weapon?.item.id, read.riven]).toEqual(['felarx', 3]);
    expect(summary(read)).toEqual([
      '0 frigid-blast',
      '1 caustic-ruinate',
      '2 galvanized-hell',
      '4 overkill',
      '5 primed-charged-shell ?',
      '6 galvanized-savvy',
      '7 primed-ammo-stock',
      'exilus galvanized-acceleration',
      'arcane primary-deadhead',
    ]);
  });

  it('reads a melee weapon’s stance, and its exilus beside it by half its name', () => {
    const read = buildIn(PRAEDOS_SHOT, library, felarx);
    expect([read.weapon?.item.id, read.riven, read.stance?.item.id]).toEqual([
      'praedos',
      7,
      'sovereign-outcast',
    ]);
    expect(summary(read)).toEqual([
      '0 amalgam-organ-shatter ?',
      '1 primed-fury',
      '2 quickening',
      '3 magnetic-rush',
      '4 gladiator-might',
      '5 gladiator-vice',
      '6 gladiator-rush',
      'exilus truths-flame ?',
      'arcane melee-careen',
    ]);
  });

  it('takes no other weapon’s name in the noise for the one the mods fit', () => {
    const noise = cardWords('Coda Mire', 2800, 930);
    const untitled = FELARX_SHOT.filter(({ text }) => !/felarx/iu.test(text));
    expect(buildIn([...FELARX_SHOT, ...noise], library, sicarus).weapon?.item.id).toBe('felarx');
    expect(buildIn([...untitled, ...noise], library, felarx).weapon).toBeUndefined();
  });

  it('leaves a slot empty where too little of its name reads, and is no Prime’s riven', () => {
    const first = (name: string) => [
      ...SICARUS_ARSENAL.filter(({ x, y }) => x > 260 || y > 200),
      ...cardWords(name, 150, 150),
    ];
    for (const name of ['Primed', 'Carnis', 'Primed Xyzzy']) {
      const read = buildIn(first(name), library, weaponOf('sicarus-prime'));
      expect([read.slots[0]?.slot, read.riven]).toEqual([1, undefined]);
    }
  });

  it('puts no mod in a second slot for what its words nearly spell', () => {
    const words = [
      ...SICARUS_ARSENAL.filter(({ x, y }) => x > 260 || y > 200),
      ...cardWords('Lethal Torxxnt', 150, 150),
    ];
    const read = buildIn(words, library, sicarus);
    expect(read.slots.filter(({ item }) => item.id === 'lethal-torrent')).toHaveLength(1);
  });

  it('finds the slots with no arcane read, from the names there are', () => {
    const without = (words: typeof FELARX_SHOT, arcane: RegExp) =>
      words.filter(({ text }) => !arcane.test(text));
    const gun = buildIn(without(FELARX_SHOT, /Deadhead/), library, felarx);
    const melee = buildIn(without(PRAEDOS_SHOT, /Careen/), library, weaponOf('praedos'));
    expect(gun.slots.map(({ slot }) => slot)).toEqual([0, 1, 2, 4, 5, 6, 7, 'exilus']);
    expect(melee.slots.map(({ slot }) => slot)).toEqual([0, 1, 2, 3, 4, 5, 6, 'exilus']);
    expect([gun.riven, melee.riven]).toEqual([3, 7]);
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

  it('puts the stance read in its slot, swinging its first combo, and takes it out if none is', () => {
    const imported = importedBuild(build, buildIn(PRAEDOS_SHOT, library, felarx), library);
    expect(imported.build.stance).toMatchObject({ id: 'sovereign-outcast', combo: 'neutral' });
    const words = [...cardWords('Primed Fury', 150, 150), ...cardWords('Quickening', 400, 150)];
    const again = importedBuild(imported, buildIn(words, library, weaponOf('praedos')), library);
    expect(again.build.stance?.id).toMatch(/^stanceless-/);
  });
});
