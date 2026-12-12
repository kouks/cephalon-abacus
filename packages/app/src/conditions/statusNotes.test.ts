import { describe, expect, it } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { evaluateNow } from '@/engine/evaluateNow';
import { DEFAULT_BUILDS } from '@/shell/builds';
import { library } from '@/testing/library';

import { statusNotesOf } from './statusNotes';

const scenarioOf = (
  weaponId: string,
  moduleIds: readonly string[],
  statuses?: Record<string, number>,
): Scenario => ({
  ...DEFAULT_BUILDS.shared,
  enemy: { ...DEFAULT_BUILDS.shared.enemy, ...(statuses !== undefined && { statuses }) },
  build: {
    weaponId,
    modules: moduleIds.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'on', overrides: [] },
    elementOrder: [],
  },
});

const notesOf = (scenario: Scenario) => {
  const hit = evaluateNow(scenario, library).byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace;
  return statusNotesOf({ library, scenario, ...(hit !== undefined && { hit }) }).map(
    ({ text }) => text,
  );
};

describe('statusNotesOf', () => {
  it('says how many Cold stacks Melee Careen needs, and that the target has none', () => {
    expect(notesOf(scenarioOf('gram-prime', ['melee-careen']))).toEqual([
      "Melee Careen counts the target's Cold stacks: it needs 10, which is Frozen. The target has none.",
    ]);
  });

  it('says what each stack gives where none is needed, and the stacks set on the target', () => {
    expect(notesOf(scenarioOf('lex-prime', ['secondary-shiver'], { freeze: 4 }))).toEqual([
      "Secondary Shiver counts the target's Cold stacks: +45% damage for each. The target has 4.",
    ]);
  });

  it('says nothing where the weapon inflicts the status itself', () => {
    expect(notesOf(scenarioOf('lex-prime', ['secondary-shiver', 'deep-freeze']))).toEqual([]);
  });

  it('says nothing for a build whose modules read no status', () => {
    expect(notesOf(scenarioOf('lex-prime', ['hornet-strike']))).toEqual([]);
  });
});
