import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { library, weaponOf } from '@/testing/library';

import { DEFAULT_BUILDS, withSlots } from './builds';
import { buildIn, importedBuild } from './screenshotBuild';

const felarx = weaponOf('felarx');

/** What Tesseract might read off the Felarx's mods in the arsenal: a name wrapped, one misread. */
const ARSENAL = `FELARX
MODS 52/60
Primed Point
Blank
Primed Ravage
Critical Deceleratlon
Galvanized Hell
Blaze
Toxic Barrage
Charged Shell
Hell's Chamber
Vigilante Supplies
Primary Merciless`;

const summary = (text: string) =>
  buildIn(text, library, felarx).slots.map(
    ({ slot, item, isExact }) => `${String(slot)} ${item.id}${isExact ? '' : ' ?'}`,
  );

describe('buildIn (ABA-109)', () => {
  it('reads the weapon, and the mods in order: 8 in the slots, the ninth in the exilus', () => {
    expect(buildIn(ARSENAL, library, felarx).weapon).toEqual({ item: felarx, isExact: true });
    expect(summary(ARSENAL)).toEqual([
      '0 primed-point-blank',
      '1 primed-ravage',
      '2 critical-deceleration ?',
      '3 galvanized-hell',
      '4 blaze',
      '5 toxic-barrage',
      '6 charged-shell',
      '7 hells-chamber',
      'exilus vigilante-supplies',
      'arcane primary-merciless',
    ]);
  });

  it('reads no weapon from text that names none, and the build’s mods for its weapon', () => {
    const read = buildIn('Galvanized Hell\nArsenal', library, felarx);
    expect(read.weapon).toBeUndefined();
    expect(summary('Galvanized Hell\nArsenal')).toEqual(['0 galvanized-hell']);
  });
});

describe('importedBuild', () => {
  const build = withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
    0: { moduleId: 'primed-ravage', rank: 3 },
  });

  it('puts every mod read in its slot at its max rank, in place of what was there', () => {
    const imported = importedBuild(
      build,
      buildIn('Galvanized Hell\nBlaze', library, felarx),
      library,
    );
    expect(imported.slots).toEqual({
      0: { moduleId: 'galvanized-hell', rank: 10 },
      1: { moduleId: 'blaze', rank: 3 },
    });
    expect(imported.build.weaponId).toBe('felarx');
  });

  it('changes the weapon to the one read', () => {
    const read = buildIn('Strun Prime\nBlaze', library, felarx);
    const imported = importedBuild(build, read, library);
    expect([imported.build.weaponId, imported.name]).toEqual(['strun-prime', 'Strun Prime']);
    expect(imported.slots).toEqual({ 0: { moduleId: 'blaze', rank: 3 } });
  });
});
