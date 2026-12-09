import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { formatError } from '#data/load/libraryError.ts';
import { loadLibrary } from '#data/load/loadLibrary.ts';
import type { LibraryFile } from '#data/load/readItems.ts';
import { cloneAsUser, userFilesOf } from '#data/load/userItems.ts';
import { rivenOf } from '#data/riven/rivenOf.ts';
import { RIVEN_STATS } from '#data/riven/rivenStats.ts';
import { findBucket } from '#data/load/findBucket.ts';
import type { Module } from '#data/schema/module.ts';
import type { Scenario } from '#data/schema/scenario.ts';
import { goldenFixtureSchema } from '#data/schema/goldenFixture.ts';
import { evaluate } from '#engine/api.ts';

import { readLibrary } from './readLibrary.ts';

const T90 = path.resolve(import.meta.dirname, '../../tests/golden/T-90-felarx-headshot.json');
const fixture = goldenFixtureSchema.parse(JSON.parse(readFileSync(T90, 'utf8')));
const riven = must(fixture.modules?.[0], "T-90's riven");
const scenario = must(fixture.cases[0], 'A case').scenario;

const fileOf = (file: string, items: readonly object[]): LibraryFile => ({
  path: file,
  text: JSON.stringify({ schemaVersion: 1, gameVersion: '44.1.4.1', source: riven.source, items }),
});

const load = (...files: readonly LibraryFile[]) => {
  const result = loadLibrary([...readLibrary(), ...files]);
  if (!result.ok) throw new Error(result.errors.map(formatError).join('\n'));
  return result.library;
};

const felarx = must(load().weapons.get('felarx'), 'Felarx');
/** T-90's riven as the game shows it (ABA-170). */
const made = rivenOf({
  id: 'user:felarx-eni-toxican',
  name: riven.name,
  gameVersion: riven.gameVersion,
  slot: 'primary',
  stats: [
    { stat: 'multishot', shown: 136.7 },
    { stat: 'weakPointDamage', shown: 276 },
    { stat: 'toxin', shown: 110.1 },
    { stat: 'critChance', shown: -88.7 },
  ],
});
const mine: Module = made.ok ? made.module : must(undefined, made.problems.join('\n'));
const userLibrary = load(
  fileOf('user/mods/rivens.json', [mine]),
  fileOf('user/weapons/weapons.json', [cloneAsUser(felarx)]),
);

/** T-90's build, with the user's Felarx and riven in place of the library's and the fixture's. */
const userScenario: Scenario = {
  ...scenario,
  build: {
    ...scenario.build,
    weaponId: 'user:felarx',
    modules: scenario.build.modules.map((entry) =>
      entry.moduleId === riven.id ? { ...entry, moduleId: mine.id } : entry,
    ),
    elementOrder: scenario.build.elementOrder.map((id) => (id === riven.id ? mine.id : id)),
  },
};

const perShot = (result: ReturnType<typeof evaluate>) => result.byAttack.map((a) => a.perShot);

describe("a user's weapon and riven (ABA-169, ABA-170)", () => {
  it('evaluate as the library and the fixture do', () => {
    const shipped = evaluate(scenario, load(fileOf('mods/fixture.json', [riven])));
    expect(perShot(evaluate(userScenario, userLibrary))).toEqual(perShot(shipped));
  });

  it('are named by their user: ids in the trace', () => {
    const traced = JSON.stringify(evaluate(userScenario, userLibrary).byAttack[0]);
    expect(traced).toContain('"user:felarx-eni-toxican"');
  });

  it('export and load again as they were', () => {
    expect(load(...userFilesOf(userLibrary))).toEqual(userLibrary);
  });
});

describe('the riven stats (ABA-170)', () => {
  it('each add to a bucket the library has, or say why not', () => {
    const library = load();
    const stats = Object.entries(RIVEN_STATS).map(([id, stat]) => {
      const bucket = 'bucket' in stat ? stat.bucket : undefined;
      return [
        id,
        bucket === undefined ? 'leftOut' in stat : findBucket(bucket, library) !== undefined,
      ];
    });
    expect(stats.filter(([, isSound]) => !isSound)).toEqual([]);
  });
});
