import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { loadLibrary } from '#data/load/loadLibrary.ts';
import { goldenFixtureSchema } from '#data/schema/goldenFixture.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { readLibrary } from './readLibrary.ts';

const T90 = path.resolve(import.meta.dirname, '../../tests/golden/T-90-felarx-headshot.json');
const fixture = goldenFixtureSchema.parse(JSON.parse(readFileSync(T90, 'utf8')));
const riven = must(fixture.modules?.[0], "T-90's riven");

const library = (() => {
  const text = JSON.stringify({
    schemaVersion: 1,
    gameVersion: riven.gameVersion,
    source: riven.source,
    items: [riven],
  });
  const result = loadLibrary([...readLibrary(), { path: 'mods/fixture.json', text }]);
  if (!result.ok) throw new Error('The library with T-90 riven does not load');
  return result.library;
})();

/** T-90's normal shot: a Felarx with Racking Wrath and a riven of -88.7% crit chance. */
const normalShot = () => {
  const { scenario } = must(fixture.cases[0], 'A case');
  return must(buildMetrics(scenario, library).byAttack[0], 'The normal shot');
};

describe("a native Incarnon's evolution chances (BIBLE §14, ABA-421)", () => {
  it("add after mods, flat: T-90's arsenal, -7.7% crit chance and 14.9% status a pellet", () => {
    const { stats, shots } = normalShot();
    const hit = must(shots[0]?.shot.hits[0], 'A hit').hit;
    // 20% × (1 - 0.887) - 10% = -7.74%, as the arsenal shows it, which no crit can come of (ABA-465).
    expect(stats.critChance.value).toBeCloseTo(-0.0774, 12);
    expect(new Set(hit.crit.tiers.map(({ tier }) => tier))).toEqual(new Set([0]));
    expect(stats.statusChance.value).toBeCloseTo(0.149, 3);
  });
});
