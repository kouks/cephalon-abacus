import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { firingModes } from '#engine/metrics/firingModes.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const weaponOf = (id: string) => must(library.weapons.get(id), `No weapon "${id}"`);

const attackOf = (weaponId: string, attackId: string) =>
  must(
    weaponOf(weaponId).attacks.find(({ id }) => id === attackId),
    `${weaponId} has no "${attackId}"`,
  );

describe('gun firing modes from their pages (ABA-441)', () => {
  it('fire as their pages say, where the data lacks it', () => {
    expect(attackOf('hind', 'semi-auto-mode')).toMatchObject({ shotType: 'hitscan', range: 300 });
    expect(attackOf('pandero-prime', 'alt-fire')).toMatchObject({ shotType: 'hitscan' });
    expect(attackOf('athodai', 'alt-fire')).toMatchObject({
      burstCount: 'magazine',
      burstDelay: 1 / 12,
    });
    expect(attackOf('neutralizer', 'cryo-grenade')).toMatchObject({
      aoe: { radius: 10, edgePct: 1 },
      forcedProcs: [{ status: 'freeze', count: 10 }],
    });
    expect(attackOf('phantasma', 'plasma-bomb-impact')).toMatchObject({ ammoCost: 11 });
    expect(attackOf('phantasma', 'cluster-bombs-explosion')).toMatchObject({ chargeTime: 1 });
    expect(attackOf('quanta', 'cube-shot-by-player')).toMatchObject({
      ammoCost: 10,
      damage: { blast: 600 },
      aoe: { radius: 6 },
    });
    expect(attackOf('efv-8-mars', 'alt-fire')).toMatchObject({
      chargeTime: 1 / 1.5,
      afterCharge: 'none',
    });
  });

  it.each([
    ['alternox', ['normal', 'alt-fire-contact']],
    ['hind', ['burst-mode', 'semi-auto-mode']],
    ['mutalist-cernos', ['uncharged-shot', 'charged-shot']],
    ['neutralizer', ['normal', 'cryo-grenade']],
    ['phantasma', ['beam', 'plasma-bomb-impact']],
    ['quanta', ['beam', 'cube-shot-by-player']],
    ['athodai', ['normal', 'alt-fire']],
    ['efv-8-mars', ['normal', 'alt-fire']],
    ['pandero-prime', ['normal', 'alt-fire']],
  ])('%s fires %j', (weaponId, modes) => {
    expect(firingModes(weaponOf(weaponId)).map(({ id }) => id)).toEqual(modes);
  });

  it('leaves out what a detonated cube doesn’t deal, and what lingers (ABA-466)', () => {
    const ids = (weaponId: string) => weaponOf(weaponId).attacks.map(({ id }) => id);
    expect(ids('quanta')).not.toContain('cube-direct-hit');
    expect(ids('alternox')).not.toContain('alt-fire-damage-over-time');
    expect(ids('mutalist-cernos')).not.toContain('toxin-cloud');
  });
});
