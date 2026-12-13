import { describe, expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { playerReadersOf } from '@/conditions/playerReaders';
import { library } from '@/testing/library';
import { switchesOf } from '@/testing/switches';

import { type Build, DEFAULT_BUILDS, withBuffs } from './builds';
import { buffsSummaryOf, combatSummaryOf, conditionalsSummaryOf } from './conditionsSummary';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

const weaponOf = (id: string) => must(library.weapons.get(id), `${id} is in the library`);

const scenarioOf = (
  settings: Partial<Build['build']> = {},
  shared: Partial<typeof DEFAULT_BUILDS.shared> = {},
): Scenario => ({
  ...DEFAULT_BUILDS.shared,
  ...shared,
  build: { ...felarx.build, ...settings },
});

describe('combatSummaryOf', () => {
  const felarxWeapon = weaponOf('felarx');

  it('names every setting, at its default too', () => {
    expect(combatSummaryOf(scenarioOf(), felarxWeapon)).toBe(
      'Strength 100% · 20 s · Not aiming · Body shots at 10 m',
    );
  });

  it('names the strength, length, aim, form and miss as set', () => {
    const scenario = scenarioOf(
      { abilityStrength: 2.45, aiming: true, incarnonForm: true },
      { duration: 60, distance: 20, aim: { head: 0.25, body: 0.75, missBy: 2 } },
    );
    expect(combatSummaryOf(scenario, felarxWeapon)).toBe(
      'Strength 245% · 60 s · Aiming · Incarnon form · Head 25% at 20 m · Misses by 2 m',
    );
  });

  it('names the part the head’s share hits, and no aiming for a melee weapon', () => {
    const scenario = scenarioOf({}, { aim: { head: 0.5, body: 0.5, weakPoint: 'back' } });
    expect(combatSummaryOf(scenario, weaponOf('gram-prime'))).toBe(
      'Strength 100% · 20 s · Back 50% at 10 m',
    );
  });
});

describe('conditionalsSummaryOf', () => {
  const switches = switchesOf({ weaponId: 'felarx', moduleIds: ['galvanized-savvy'] });
  const counted = switches.filter(({ trigger }) => trigger !== 'whileAiming').length;

  it('counts those that start on, of all but those aiming sets', () => {
    expect(counted).toBeGreaterThan(0);
    const all = `${String(counted)} of ${String(counted)} on`;
    expect(conditionalsSummaryOf({ switches }, scenarioOf())).toBe(all);
    const off = scenarioOf({ conditionals: { all: 'off', overrides: [] } });
    expect(conditionalsSummaryOf({ switches }, off)).toBe(`0 of ${String(counted)} on`);
  });

  it('leaves out a conditional that aiming sets, whose row says so', () => {
    const aimed = switchesOf({ weaponId: 'felarx', moduleIds: ['laser-sight'] });
    const others = aimed.filter(({ trigger }) => trigger !== 'whileAiming').length;
    expect(others).toBeLessThan(aimed.length);
    const all = `${String(others)} of ${String(others)} on`;
    expect(conditionalsSummaryOf({ switches: aimed }, scenarioOf())).toBe(
      others === 0 ? 'None in the build' : all,
    );
  });

  it('names the kills elsewhere where any are set', () => {
    expect(conditionalsSummaryOf({ switches: [] }, scenarioOf({}, { killRate: 1.5 }))).toBe(
      'None in the build · 1.5 kills/s',
    );
  });

  it('names the energy set where a module reads it, and the max where one reads that', () => {
    const summaryOf = (settings: Partial<Build['build']>) => {
      const scenario = scenarioOf(settings);
      const readers = playerReadersOf({ library, scenario, switches: [], onChange: vi.fn() });
      return conditionalsSummaryOf({ switches: [], readers }, scenario);
    };
    const player = { energy: 150, maxEnergy: 300 };
    expect(summaryOf({ modules: [{ moduleId: 'secondary-surge' }], player })).toBe(
      'None in the build · 150 energy',
    );
    expect(summaryOf({ modules: [{ moduleId: 'primary-overcharge' }], player })).toBe(
      'None in the build · 150 of 300 energy',
    );
    expect(summaryOf({ modules: [{ moduleId: 'primary-bulwark' }], player })).toBe(
      'None in the build',
    );
  });

  it('says the weapon reloads while holstered, where that is on', () => {
    expect(conditionalsSummaryOf({ switches: [], holster: { stacks: 1 } }, scenarioOf())).toBe(
      'None in the build · Reloads while holstered',
    );
    expect(conditionalsSummaryOf({ switches: [], holster: { stacks: 0 } }, scenarioOf())).toBe(
      'None in the build',
    );
  });

  it('says so before the energy', () => {
    const player = { energy: 150, maxEnergy: 300 };
    const scenario = scenarioOf({ modules: [{ moduleId: 'primary-overcharge' }], player });
    const readers = playerReadersOf({ library, scenario, switches: [], onChange: vi.fn() });
    expect(conditionalsSummaryOf({ switches: [], readers, holster: { stacks: 1 } }, scenario)).toBe(
      'None in the build · Reloads while holstered · 150 of 300 energy',
    );
  });
});

describe('buffsSummaryOf', () => {
  it('names the first two buffs, and counts the rest', () => {
    expect(buffsSummaryOf(felarx, library)).toBe('None in the fight');
    const two = withBuffs(felarx, [{ moduleId: 'roar' }, { moduleId: 'eclipse' }]);
    expect(buffsSummaryOf(two, library)).toBe('Roar, Eclipse (Solar)');
    const three = withBuffs(felarx, [...(two.buffs ?? []), { moduleId: 'xatas-whisper' }]);
    expect(buffsSummaryOf(three, library)).toBe('Roar, Eclipse (Solar) +1');
  });
});
