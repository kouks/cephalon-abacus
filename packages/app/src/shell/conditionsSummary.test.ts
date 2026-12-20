import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { GROUP } from '@/testing/group';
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

  it('names every setting, at its default too, but the strength, which the Warframe tab has', () => {
    expect(combatSummaryOf(scenarioOf({ abilityStrength: 2.45 }), felarxWeapon)).toBe(
      'Not aiming · Body shots at 10 m',
    );
  });

  it('names the aim, form and miss as set, and not the length, which is the run’s', () => {
    const scenario = scenarioOf(
      { aiming: true, incarnonForm: true },
      { duration: 60, distance: 20, aim: { head: 0.25, body: 0.75, missBy: 2 } },
    );
    expect(combatSummaryOf(scenario, felarxWeapon)).toBe(
      'Aiming · Incarnon form · Head 25% at 20 m · Misses by 2 m',
    );
  });

  it('names the part the head’s share hits, and no aiming or distance for a melee weapon (ABA-620)', () => {
    const scenario = scenarioOf({}, { aim: { head: 0.5, body: 0.5, weakPoint: 'back' } });
    expect(combatSummaryOf(scenario, weaponOf('gram-prime'))).toBe('Back 50%');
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

  it('leaves the kills elsewhere out for a battle group, as its fight does (ABA-593)', () => {
    const scenario = scenarioOf({}, { killRate: 1.5, group: GROUP });
    expect(conditionalsSummaryOf({ switches: [] }, scenario)).toBe('None in the build');
  });

  it('names the casts where any are set (ABA-341)', () => {
    const both = scenarioOf({}, { killRate: 1.5, castRate: 0.2 });
    expect(conditionalsSummaryOf({ switches: [] }, both)).toBe(
      'None in the build · 1.5 kills/s · 0.2 casts/s',
    );
  });

  it('says the weapon reloads while holstered, where that is on', () => {
    const holster = { name: 'Felarx', trigger: 'use holster to reload' };
    const on = { switches: [], holster: { ...holster, stacks: 1 } };
    expect(conditionalsSummaryOf(on, scenarioOf())).toBe(
      'None in the build · Reloads while holstered',
    );
    const off = { switches: [], holster: { ...holster, stacks: 0 } };
    expect(conditionalsSummaryOf(off, scenarioOf())).toBe('None in the build');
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
