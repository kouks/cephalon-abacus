import { describe, expect, it } from 'vitest';

import { weapon } from '@abacus/data/testing/fixtures';

import { mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** Resupply at its most: 25% of each hit as the element picked, doubled on sniper rifles. */
const RESUPPLY = mod('resupply', [], {
  spawns: [
    {
      id: 'resupply',
      pct: 0.25,
      damageType: 'chosen',
      procRule: 'always',
      critRule: 'never',
      factionRule: 'again',
      doubledFor: ['sniper'],
      clearedByReload: true,
      notOnBatteries: true,
    },
  ],
});

/** 100 Impact a hit, no crits, no procs of its own: 8 shots/s, 45 rounds, 2 s to reload. */
const PLAIN = attackOf('normal', { damage: { impact: 100 }, critChance: 0, statusChance: 0 });

const picking = (element?: string) => ({
  attacks: [PLAIN],
  modules: [RESUPPLY],
  build: { modules: [{ moduleId: 'resupply', ...(element === undefined ? {} : { element }) }] },
});

const extrasOf = (trace: readonly HitTrace[]) =>
  trace.filter(({ extraOf }) => extraOf !== undefined);

const totalOf = ({ perType }: HitTrace) =>
  [...perType.values()].reduce((sum, value) => sum + value, 0);

describe('Resupply’s extra hits (the wiki’s Resupply page, BIBLE §13)', () => {
  it('are of the element the build picks, sure to proc it', () => {
    const [extra] = extrasOf(measureBuild(picking('heat')).trace);
    expect([...(extra?.perType.keys() ?? [])]).toEqual(['heat']);
    expect(extra && totalOf(extra)).toBeCloseTo(25, 9);
    expect(extra?.procs).toEqual([{ status: 'ignite', count: 1 }]);
  });

  it('are none, with a warning, when the build picks no element', () => {
    const { trace, warnings } = measureBuild(picking());
    expect(extrasOf(trace)).toEqual([]);
    expect(warnings).toContainEqual({ code: 'noElementChosen', moduleId: 'resupply' });
  });

  it('are doubled on a sniper rifle', () => {
    const sniper = { ...picking('toxin'), weaponChange: { class: ['sniper'] } };
    const [extra] = extrasOf(measureBuild(sniper).trace);
    expect(extra && totalOf(extra)).toBeCloseTo(50, 9);
  });

  it('are none on a battery weapon', () => {
    const { magazine, maxAmmo } = weapon.ammo;
    const ammo = { magazine, maxAmmo, reloadStyle: 'battery', regenRate: 10, regenDelay: 1 };
    const battery = { ...picking('toxin'), weaponChange: { ammo } };
    expect(extrasOf(measureBuild(battery).trace)).toEqual([]);
  });

  it('stop once the weapon reloads, in a fight', () => {
    const fight = { ...picking('toxin'), scenario: { duration: 9 } };
    const { trace } = simulateBuild(fight);
    const reloadAt = 45 / 8;
    const before = trace.filter(({ t }) => t < reloadAt);
    const after = trace.filter(({ t }) => t > reloadAt);
    expect(extrasOf(before).length).toBeGreaterThan(0);
    expect(after.length).toBeGreaterThan(0);
    expect(extrasOf(after)).toEqual([]);
  });
});
