import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Player } from '@abacus/data/schema/player';

import { DEFAULT_BUILDS } from '@/shell/builds';
import { library } from '@/testing/library';

import { withPlayerDefaults } from './playerDefaults';
import { givenAt, readerOf, statsOf } from './playerStats';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build').build;

const buildWith = (moduleIds: readonly string[], player?: Player) => ({
  ...felarx,
  modules: moduleIds.map((moduleId) => ({ moduleId })),
  ...(player === undefined ? {} : { player }),
});

const playerOf = (moduleIds: readonly string[], player?: Player) =>
  withPlayerDefaults(buildWith(moduleIds, player), library).player;

describe('withPlayerDefaults', () => {
  it('starts each reader at what maxes its bonus', () => {
    expect(playerOf(['primary-bulwark'])).toEqual({ armor: 1500 });
    expect(playerOf(['primary-overcharge'])).toEqual({ energy: 1000, maxEnergy: 1000 });
    expect(playerOf(['secondary-surge'])).toEqual({ energy: 1400, maxEnergy: 1400 });
    expect(playerOf(['melee-retaliation'])).toEqual({ shields: 2800 });
  });

  it('gives Overcharge with Surge the energy Surge needs, and a max energy to hold it', () => {
    expect(playerOf(['primary-overcharge', 'secondary-surge'])).toEqual({
      energy: 1400,
      maxEnergy: 1400,
    });
  });

  it('keeps what the player set, 0 included, and fills only the rest, the energy at the max', () => {
    expect(playerOf(['primary-bulwark'], { armor: 0 })).toEqual({ armor: 0 });
    expect(playerOf(['primary-overcharge'], { maxEnergy: 300 })).toEqual({
      energy: 300,
      maxEnergy: 300,
    });
    expect(playerOf(['secondary-surge'], { energy: 200, maxEnergy: 300 })).toEqual({
      energy: 200,
      maxEnergy: 300,
    });
  });

  it('is the build itself where nothing is left to fill', () => {
    const bare = buildWith([]);
    expect(withPlayerDefaults(bare, library)).toBe(bare);
    const set = buildWith(['primary-bulwark'], { armor: 1200 });
    expect(withPlayerDefaults(set, library)).toBe(set);
  });

  it('reaches every reader’s most in the library, which one less doesn’t', () => {
    const readers = [...library.modules.values()].filter((module) => statsOf(module).length > 0);
    expect(readers.length).toBeGreaterThan(3);
    for (const module of readers) {
      const player = must(playerOf([module.id]), `${module.id} gets a player`);
      for (const stat of statsOf(module)) {
        const effect = readerOf(module, stat);
        // Overcharge's energy is its switch, not a value; overshields stay unset.
        if (effect === undefined || typeof effect.value === 'number' || stat === 'overshields') {
          continue;
        }
        const most = must(effect.value.max, `${module.id} has a most`);
        const amount = player[stat] ?? 0;
        expect(givenAt(effect, amount), module.id).toBeCloseTo(most, 9);
        expect(givenAt(effect, amount - 1), module.id).toBeLessThan(most);
      }
    }
  });
});
