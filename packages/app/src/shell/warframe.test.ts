import { expect, it } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';

import { withWarframe } from './builds';
import { DEFAULT_BUILDS } from './builds';
import {
  emptied,
  type WarframeLayout,
  warframeModulesOf,
  warframeOptionsOf,
  warframeSummaryOf,
} from './warframe';

const ARACHNE = { moduleId: 'arcane-arachne', rank: 5 };
const AVENGER = { moduleId: 'arcane-avenger', rank: 5 };
const CORROSIVE = { moduleId: 'corrosive-projection', rank: 5 };

const felarx = DEFAULT_BUILDS.builds[0];

const burstWith = (warframe: WarframeLayout, enemyId = 'neutral-dummy') => {
  if (felarx === undefined) throw new Error('No default build');
  const { build } = withWarframe(felarx, warframe);
  const { shared } = DEFAULT_BUILDS;
  const enemy = { ...shared.enemy, id: enemyId };
  return evaluateNow({ ...shared, build, enemy, mode: 'expected' }, library).burstDps;
};

it('lists auras for the aura, and Warframe arcanes for the arcanes, not the other’s', () => {
  const aura = warframeOptionsOf('aura', {}, library).map(({ id }) => id);
  expect(aura).toEqual([
    'none',
    'corrosive-projection',
    'dead-eye',
    'elemental-focus',
    'empowered-blades',
    'holster-amp',
    'melee-guidance',
    'pistol-amp',
    'ready-steel',
    'rifle-amp',
    'shield-disruption',
    'shotgun-amp',
    'steel-charge',
    'swift-momentum',
    'worthy-comradery',
  ]);
  const arcanes = warframeOptionsOf('arcane2', { arcane1: ARACHNE }, library).map(({ id }) => id);
  expect(arcanes).toContain('arcane-avenger');
  expect(arcanes).not.toContain('arcane-arachne');
  expect(arcanes).not.toContain('primary-merciless');
});

it('sums itself up, and writes its modules in slot order', () => {
  const warframe = { arcane2: AVENGER, aura: CORROSIVE, arcane1: ARACHNE };
  expect(warframeSummaryOf(warframe, library)).toBe(
    'Corrosive Projection · Arcane Arachne · Arcane Avenger',
  );
  expect(warframeSummaryOf({ arcane1: ARACHNE }, library)).toBe('Arcane Arachne');
  expect(warframeSummaryOf({}, library)).toBe('No aura, arcanes or shards');
  const vigor = { moduleId: 'vigilante-vigor' };
  expect(warframeSummaryOf({ arcane1: ARACHNE }, library, [vigor])).toBe(
    'Arcane Arachne · Vigilante Set ×1',
  );
  expect(warframeModulesOf(warframe)).toEqual([CORROSIVE, ARACHNE, AVENGER]);
  expect(emptied(warframe, 'aura')).toEqual({ arcane2: AVENGER, arcane1: ARACHNE });
});

it('reaches the weapon: Arcane Arachne adds damage, and Corrosive Projection strips armor', () => {
  expect(burstWith({ arcane1: ARACHNE })).toBeGreaterThan(burstWith({}));
  const armored = 'aerial-commander';
  expect(burstWith({ aura: CORROSIVE }, armored)).toBeGreaterThan(burstWith({}, armored));
});

const VIOLET = { moduleId: 'tauforged-violet-shard-primary-electricity' };

it('lists every shard for each shard slot, the shards in the others too, as shards repeat', () => {
  const options = warframeOptionsOf('shard2', { shard1: VIOLET }, library).map(({ id }) => id);
  expect(options).toHaveLength(1 + 28);
  expect(options).toContain(VIOLET.moduleId);
  expect(warframeOptionsOf('aura', { shard1: VIOLET }, library)).not.toContainEqual(
    expect.objectContaining({ id: VIOLET.moduleId }),
  );
});

it('counts its shards in the summary, after the aura and arcanes, and they reach the weapon', () => {
  const warframe = { shard1: VIOLET, shard3: VIOLET, arcane1: ARACHNE };
  expect(warframeSummaryOf(warframe, library)).toBe('Arcane Arachne · 2 shards');
  expect(warframeSummaryOf({ shard5: VIOLET }, library)).toBe('1 shard');
  expect(burstWith({ shard1: VIOLET })).toBeGreaterThan(burstWith({}));
});
