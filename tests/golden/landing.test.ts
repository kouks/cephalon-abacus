import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { compare } from './compare';
import { loadFixtures } from './loadFixtures';
import { runOf } from './runOf';

/**
 * The tests the landing page shows, each with its GitHub issue, which a reader can follow (ABA-325):
 * each fixture's first case, and the reading of it named.
 */
const SHOWN = [
  { id: 'T-12', issue: 158, what: 'yellow hit', reading: 'Yellow hit' },
  { id: 'T-70', issue: 84, what: 'bleed tick of a white hit', reading: 'Bleed tick' },
  { id: 'T-77', issue: 96, what: 'bleed tick of a white hit', reading: 'Bleed tick' },
  { id: 'T-81', issue: 113, what: 'yellow hit', reading: 'Yellow hit' },
  { id: 'T-82', issue: 115, what: 'white hit', reading: 'White hit' },
] as const;

it('gives the landing page its in-game tests, each reading beside the engine’s', async () => {
  const fixtures = loadFixtures();
  const tests = SHOWN.map(({ id, issue, what, reading }) => {
    const { fixture } = must(
      fixtures.find((file) => file.fixture.id === id),
      `No fixture ${id}`,
    );
    const { scenario, merged, observed, tolerance } = must(fixture.cases[0], `${id} has no case`);
    const run = runOf(fixture, scenario, merged);
    const found = compare(observed, run, { ...fixture.tolerance, ...tolerance }).find(
      (comparison) => comparison.what === what,
    );
    if (found === undefined || !('observed' in found) || found.computed === undefined) {
      throw new Error(`${id} reads no ${what} as one number`);
    }
    const shown = { inGame: found.observed, abacus: Math.round(found.computed) };
    return { id, issue, question: fixture.question, reading, ...shown };
  });
  const json = `${JSON.stringify({ count: fixtures.length, tests }, null, 2)}\n`;
  // `pnpm test:golden -u` writes it again once a fixture or the engine changes it.
  await expect(json).toMatchFileSnapshot('../../packages/app/src/landing/inGameTests.json');
});
