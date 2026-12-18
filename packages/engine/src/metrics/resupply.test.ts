import { describe, expect, it } from 'vitest';

import { weapon } from '@abacus/data/testing/fixtures';

import { add, mod } from '@/testing/build';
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
  reloadsByCast: true,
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

describe('reloading by casting Resupply (ABA-388)', () => {
  const reloadAt = 45 / 8;
  const fightOf = (mode: 'expected' | 'montecarlo', build: object, modules = [RESUPPLY]) => ({
    ...picking('toxin'),
    modules,
    build: { ...picking('toxin').build, ...build },
    scenario: { duration: 9, mode, runs: 1 },
  });
  const shotsOf = (trace: readonly (HitTrace & { readonly t: number })[]) =>
    trace.filter(({ extraOf }) => extraOf === undefined);

  it('takes no reload time, so sustained DPS is burst DPS, and the card reads 2 s → 0', () => {
    const cast = measureBuild(fightOf('expected', { reloadByCast: true }));
    expect(cast.sustainedDps).toBeCloseTo(cast.burstDps, 9);
    expect(cast.byAttack[0]?.stats.reloadTime).toEqual({
      base: 2,
      value: 0,
      totals: [],
      steps: [{ how: 'cast', from: 2, value: 0, parts: [] }],
    });
    const reloads = measureBuild(fightOf('expected', {}));
    expect(reloads.sustainedDps).toBeLessThan(reloads.burstDps);
  });

  it.each(['expected', 'montecarlo'] as const)(
    'keeps the extra hit on every shot, and casts in place of each reload (%s)',
    (mode) => {
      const { trace, timeline } = simulateBuild(fightOf(mode, { reloadByCast: true }));
      expect(shotsOf(trace)).toHaveLength(72);
      expect(extrasOf(trace)).toHaveLength(72);
      const kinds = timeline.events.map(({ kind }) => kind);
      expect(kinds).not.toContain('reload');
      expect(timeline.events.filter(({ kind }) => kind === 'cast')).toEqual([
        { kind: 'cast', t: reloadAt, source: { id: 'resupply', name: 'resupply' } },
      ]);
    },
  );

  it.each(['expected', 'montecarlo'] as const)(
    'reloads as before without the flag (%s)',
    (mode) => {
      const { trace, timeline } = simulateBuild(fightOf(mode, { reloadByCast: false }));
      expect(shotsOf(trace)).toHaveLength(56);
      expect(extrasOf(trace)).toHaveLength(45);
      expect(timeline.events).toContainEqual({ kind: 'reload', t: reloadAt, until: reloadAt + 2 });
      expect(timeline.events.map(({ kind }) => kind)).not.toContain('cast');
    },
  );

  it('changes nothing without a module cast to reload', () => {
    const plain = (build: object) => simulateBuild(fightOf('expected', build, [])).timeline.events;
    expect(plain({ reloadByCast: true })).toEqual(plain({}));
    expect(plain({ reloadByCast: true })).toContainEqual({
      kind: 'reload',
      t: reloadAt,
      until: reloadAt + 2,
    });
  });
});

describe('a cast in place of a reload isn’t a reload (Blood Forge’s page, ABA-543)', () => {
  /** Blood Forge: cast in place of the reload, with no extra hit. */
  const FORGE = mod('blood-forge', [], { reloadsByCast: true });
  const stacking = (trigger: string, more: object = {}) => ({
    condition: {
      trigger,
      target: 'self',
      stacks: { max: 500, perTrigger: 1, decay: 'all', ...more },
    },
  });
  /** +1% crit chance a hit, all gone on a reload, as Hata-Satya's. */
  const RESETS = mod('resets', [
    add('crit.chance', 0.01, stacking('onHit', { resetOn: 'onReload' })),
  ]);
  /** +1 a reload, as Clip Delegation's stacks come from its reloads. */
  const EARNS = mod('earns', [add('damage.base', 1, stacking('onReload'))]);

  /** The stacks each switch was at on the fight's last hit. */
  const lastStacks = (reloadByCast: boolean) => {
    const modules = [FORGE, RESETS, EARNS];
    const build = { modules: modules.map(({ id }) => ({ moduleId: id })), reloadByCast };
    const { trace } = simulateBuild({
      attacks: [PLAIN],
      modules,
      build,
      scenario: { duration: 9 },
    });
    const switches = trace.at(-1)?.switches ?? [];
    return Object.fromEntries(switches.map(({ source, stacks }) => [source.id, stacks]));
  };

  it('keeps the stacks a reload resets, and earns none a reload gives', () => {
    expect(lastStacks(true)).toEqual({ resets: 71, earns: 0 });
  });

  it('reloads as before without the flag', () => {
    const { resets, earns } = lastStacks(false);
    expect(resets).toBeLessThan(45);
    expect(earns).toBe(1);
  });
});
