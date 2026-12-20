import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupLayout } from '@/group/groupLayout';
import { MELEE_DISTANCE } from '@/group/standing';
import { groupOf, groupSetupOf } from '@/testing/group';
import { attackOf, fightOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** A swing a second whose damage falls off past 2 m, to half at 20 m, so where it is dealt from shows. */
const SWING = attackOf('normal', {
  statusChance: 0,
  ammoCost: 0,
  fireRate: 1,
  falloff: { start: 2, end: 20, minPct: 0.5 },
});
const MELEE = { melee: { range: 2.5, comboDuration: 5, followThrough: 0.6, stanceClass: 'sword' } };
const GUN = {};

/** The setup at a distance, with a melee weapon or the same attack on a gun. */
const setupAt = (distance: number, weaponChange: object, group?: object) => ({
  ...groupSetupOf({ attacks: [SWING], scenario: { distance, duration: 2, group } }),
  weaponChange,
});

describe('a melee player stands beside each target of a group, whatever the distance set (BIBLE §18, ABA-620)', () => {
  it('fights one enemy from the distance set, as a reading from afar was taken (T-86)', () => {
    const [near, far] = [1, 30].map((distance) => measureBuild(setupAt(distance, MELEE)));
    expect(far?.perShot).toBeLessThan(near?.perShot ?? 0);
  });

  it('fights a group the same from any distance set', () => {
    const spread = groupOf(['grunt', 'grunt'], {
      placed: [
        { id: 'grunt', x: 0, y: 10 },
        { id: 'grunt', x: 20, y: 10 },
      ],
    });
    const fought = (distance: number) =>
      simulateBuild(setupAt(distance, MELEE, spread)).timeline.group?.enemies;
    expect(fought(30)).toEqual(fought(1));
  });

  it('reaches the enemies beside its target in a huddle at the default 10 m', () => {
    const huddle = groupOf(['chief', 'grunt', 'grunt'], {
      placed: [
        { id: 'chief', x: 0, y: 10 },
        { id: 'grunt', x: 1, y: 10 },
        { id: 'grunt', x: 0, y: 11 },
      ],
    });
    const fought = simulateBuild(setupAt(10, MELEE, huddle));
    const group = must(fought.timeline.group, 'A group fight');
    expect(group.enemies.map(({ taken }) => taken.asTarget + taken.splash > 0)).toEqual([
      true,
      true,
      true,
    ]);
    expect(group.beside).toBe(MELEE_DISTANCE);
    const gun = must(simulateBuild(setupAt(10, GUN, huddle)).timeline.group, 'A group fight');
    expect(gun.beside).toBeUndefined();
  });

  it('lays a formation out as it fights it, its nearest 1 m off, and says so', () => {
    const formed = { formation: 'huddle', count: 6, roster: [{ id: 'grunt', share: 1 }] };
    const { scenario, library } = fightOf(
      setupAt(10, MELEE, { ...formed, targeting: { rule: 'value' } }),
    );
    const group = must(scenario.group, 'A group');
    const standing = { group, distance: 10, weaponId: scenario.build.weaponId };
    const melee = groupLayout(standing, library);
    expect(melee.beside).toBe(MELEE_DISTANCE);
    expect(Math.min(...melee.enemies.map(({ y }) => y))).toBeCloseTo(MELEE_DISTANCE, 9);
    const shown = groupLayout({ group, distance: 10 }, library);
    expect(shown.beside).toBeUndefined();
    expect(Math.min(...shown.enemies.map(({ y }) => y))).toBeCloseTo(10, 9);
  });
});
