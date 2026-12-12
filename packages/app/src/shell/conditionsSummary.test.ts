import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';
import { switchesOf } from '@/testing/switches';

import { type Build, DEFAULT_BUILDS, withBuffs } from './builds';
import { conditionsSummaryOf } from './conditionsSummary';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

const summaryOf = (
  build: Build,
  shared: Partial<typeof DEFAULT_BUILDS.shared> = {},
  switches = switchesOf({ weaponId: 'felarx', moduleIds: [] }),
) =>
  conditionsSummaryOf({
    build,
    scenario: { ...DEFAULT_BUILDS.shared, ...shared, build: build.build },
    library,
    switches,
  });

const withSettings = (settings: Partial<Build['build']>): Build => ({
  ...felarx,
  build: { ...felarx.build, ...settings },
});

describe('conditionsSummaryOf', () => {
  it('says Defaults where nothing differs from them', () => {
    expect(summaryOf(felarx)).toBe('Defaults');
  });

  it('names the ability strength where it isn’t 100%', () => {
    expect(summaryOf(withSettings({ abilityStrength: 2.45 }))).toBe('Strength 245%');
    expect(summaryOf(withSettings({ abilityStrength: 1 }))).toBe('Defaults');
  });

  it('names the fight’s length where it isn’t the default', () => {
    expect(summaryOf(felarx, { duration: 60 })).toBe('60 s');
  });

  it('names the aim, distance and miss where they aren’t the defaults', () => {
    const aim = { head: 0.25, body: 0.75, missBy: 2 };
    expect(summaryOf(felarx, { aim, distance: 20 })).toBe('Head 25% · 20 m · Misses by 2 m');
    expect(summaryOf(felarx, { aim: { ...aim, weakPoint: 'back' } })).toBe(
      'Back 25% · Misses by 2 m',
    );
    expect(summaryOf(felarx, { distance: 10 })).toBe('Defaults');
  });

  it('names the kills elsewhere where any are set', () => {
    expect(summaryOf(felarx, { killRate: 1.5 })).toBe('1.5 kills/s');
  });

  it('counts the conditionals that start off, but those aiming sets', () => {
    const switches = switchesOf({ weaponId: 'felarx', moduleIds: ['galvanized-savvy'] });
    const off = withSettings({ conditionals: { all: 'off', overrides: [] } });
    const counted = switches.filter(({ trigger }) => trigger !== 'whileAiming').length;
    expect(counted).toBeGreaterThan(0);
    const noun = counted === 1 ? 'conditional' : 'conditionals';
    expect(summaryOf(off, {}, switches)).toBe(`${String(counted)} ${noun} off`);
    expect(summaryOf(felarx, {}, switches)).toBe('Defaults');
  });

  it('leaves out a conditional that aiming sets, whose row says so', () => {
    const switches = switchesOf({ weaponId: 'felarx', moduleIds: ['laser-sight'] });
    expect(switches.some(({ trigger }) => trigger === 'whileAiming')).toBe(true);
    expect(summaryOf(felarx, {}, switches)).toBe('Defaults');
  });

  it('names the first two buffs, and counts the rest', () => {
    const two = withBuffs(felarx, [{ moduleId: 'roar' }, { moduleId: 'eclipse' }]);
    expect(summaryOf(two)).toBe('Roar, Eclipse (Solar)');
    const three = withBuffs(felarx, [...(two.buffs ?? []), { moduleId: 'xatas-whisper' }]);
    expect(summaryOf(three)).toBe('Roar, Eclipse (Solar) +1');
  });

  it('says Incarnon form where it is on, and joins every part in order', () => {
    const build = withBuffs(withSettings({ abilityStrength: 2.45, incarnonForm: true }), [
      { moduleId: 'roar' },
    ]);
    expect(summaryOf(build, { duration: 60 })).toBe(
      'Strength 245% · 60 s · Roar · Swaps to Incarnon form',
    );
  });
});
