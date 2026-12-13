import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { factorWords, nameOfFactor } from './factors';

const factorsOf = (moduleId: string) => {
  const scenario = scenarioOf({
    weaponId: 'lex-prime',
    modules: [{ moduleId }],
    player: { energy: 150, maxEnergy: 150 },
  });
  const hit = evaluateNow(scenario, library).byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace;
  return must(hit, 'A first hit').factors;
};

it('names a final multiplier after the module that made it', () => {
  const surge = factorsOf('secondary-surge').filter(({ name }) => name === 'final.surge');
  expect(surge).not.toHaveLength(0);
  expect(nameOfFactor(surge)).toBe('Secondary Surge');
});

it('names any other factor in its words, and a final one no module made by its bucket', () => {
  const base = factorsOf('secondary-surge').filter(({ name }) => name === 'base');
  expect(nameOfFactor(base)).toBe('Base damage');
  expect(nameOfFactor([{ name: 'final.surge', value: 1, effects: [] }])).toBe(
    factorWords('final.surge'),
  );
});
