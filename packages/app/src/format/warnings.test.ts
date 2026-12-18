import type { Warning } from '@abacus/engine';
import { describe, expect, it } from 'vitest';

import { isLeftOut, listedWarnings, sentenceOf } from './warnings';

/** One of each code; the table of sentences is exhaustive by its type. */
const WARNINGS: readonly Warning[] = [
  { code: 'unknownModule', moduleId: 'serration' },
  { code: 'duplicateModule', moduleId: 'serration' },
  { code: 'noElementChosen', moduleId: 'resupply' },
  { code: 'exclusiveGroup', moduleId: 'amalgam-serration', keptId: 'serration' },
  { code: 'rankAboveMax', moduleId: 'serration', rank: 12, max: 10 },
  { code: 'lockedBucket', sourceId: 'split-chamber', bucket: 'multishot', lockedBy: 'acuity' },
  { code: 'stacksAboveMax', sourceId: 'galvanized-chamber', trigger: 'onKill', stacks: 7, max: 5 },
  { code: 'unusedOverride', sourceId: 'galvanized-scope', trigger: 'whileAiming' },
  { code: 'unusedOverride', sourceId: 'serration', trigger: 'onKill' },
  { code: 'unusedElement', sourceId: 'serration' },
  { code: 'noProgenitor', weaponId: 'soma-prime' },
  { code: 'unknownAttack', attackId: 'alternate' },
  { code: 'noRotation', attackId: 'normal' },
  { code: 'noMeleeForm', weaponId: 'gram-prime' },
  { code: 'unknownStance', stanceId: 'cleaving-whirlwind' },
  { code: 'unknownZoom', zoom: 6 },
  { code: 'unknownHook', hookId: 'weapon.kohm.spool' },
  { code: 'otherClassStance', stanceId: 'cleaving-whirlwind', stanceClass: 'heavy-blade' },
  { code: 'noStanceCombo', stanceId: 'cleaving-whirlwind', combo: 'block' },
  { code: 'untimedCombo', stanceId: 'cleaving-whirlwind', combo: 'neutral' },
  { code: 'approximateComboTime', stanceId: 'cleaving-whirlwind', combo: 'neutral' },
  { code: 'unknownPart', part: 'mouth' },
  { code: 'unknownStatus', status: 'frozen' },
  { code: 'ticksAlone', status: 'bleed' },
  { code: 'statusAboveMost', status: 'virus', stacks: 12, most: 10 },
  { code: 'outOfRange', attackId: 'normal', range: 20, distance: 24.5 },
  { code: 'missesTarget', attackId: 'normal', missBy: 3, radius: 0 },
  { code: 'missesTarget', attackId: 'normal', missBy: 3, radius: 2.5 },
  { code: 'missingLayer', layer: 'shield' },
  { code: 'leftOut', attackId: 'normal', what: 'beamRamp' },
  { code: 'leftOut', attackId: 'normal', what: 'spoolUp' },
  { code: 'leftOut', attackId: 'normal', what: 'mergedStacks' },
  { code: 'leftOut', attackId: 'normal', what: 'detonationExtras' },
  { code: 'leftOut', attackId: 'normal', what: 'statusMultiplier' },
  { code: 'leftOut', attackId: 'normal', what: 'incarnonCharge' },
  { code: 'leftOut', attackId: 'normal', what: 'incarnonSwaps' },
  { code: 'enemyLeftOut', enemyId: 'zealoid-prelate', what: 'attenuation' },
];

const NAMES: Readonly<Record<string, string>> = {
  serration: 'Serration',
  'amalgam-serration': 'Amalgam Serration',
  normal: 'Auto',
  multishot: 'multishot',
  'split-chamber': 'Split Chamber',
  acuity: 'Acuity',
};

/** As the library will: a name for every id, here the id capitalised where the test has none. */
const nameOf = (id: string) => NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1);

describe('warnings', () => {
  it.each(WARNINGS.map((warning) => [warning.code, warning] as const))(
    '%s reads as a whole sentence',
    (_, warning) => {
      const sentence = sentenceOf(warning, nameOf);
      expect(sentence).toMatch(/^[A-Z].*\.$/);
      expect(sentence).not.toMatch(/undefined|\[object/);
    },
  );

  it.each([
    [
      { code: 'exclusiveGroup', moduleId: 'amalgam-serration', keptId: 'serration' },
      "Amalgam Serration can't go with Serration, so it's left out.",
    ],
    [
      { code: 'lockedBucket', sourceId: 'split-chamber', bucket: 'multishot', lockedBy: 'acuity' },
      "Split Chamber can't change multishot: Acuity locks it.",
    ],
    [
      { code: 'outOfRange', attackId: 'normal', range: 20, distance: 24.5 },
      "The target is 24.5 m away, past Auto's range of 20 m: it deals nothing.",
    ],
  ] satisfies readonly (readonly [Warning, string])[])(
    'names items and units: %s',
    (warning, sentence) => {
      expect(sentenceOf(warning, nameOf)).toBe(sentence);
    },
  );

  it('tells what is left out from what is wrong with the build', () => {
    expect(WARNINGS.filter(isLeftOut)).toHaveLength(8);
  });

  it('lists only what the fight leaves out too, of what the per-shot maths does', () => {
    const tennokai = { code: 'leftOut', attackId: 'normal', what: 'tennokaiHeavies' } as const;
    const { problems, leftOut } = listedWarnings([...WARNINGS, tennokai]);
    expect(leftOut.map((warning) => warning.code === 'leftOut' && warning.what)).toEqual([
      'statusMultiplier',
      false,
    ]);
    expect(leftOut[1]).toMatchObject({ code: 'enemyLeftOut' });
    expect(problems).toEqual(WARNINGS.filter((warning) => !isLeftOut(warning)));
  });
});
