import type { GoldenFixture } from '@abacus/data/schema/goldenFixture';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Result } from '@abacus/engine';
import { evaluate } from '@abacus/engine';

import { libraryWith } from './loadFixtures';
import type { Run } from './replay';
import { enemyWith } from './replay';

type ShotHit = Result['byAttack'][number]['shots'][number]['shot']['hits'][number];

const mergedOf = ({ hit }: ShotHit) =>
  hit.trace.factors.find(({ name }) => name === 'multishot')?.value;

/** The result with only the hits of a beam that summed this many pellets (BIBLE §6, T-60). */
const onlyMerged = (result: Result, merged: number | undefined): Result =>
  merged === undefined
    ? result
    : {
        ...result,
        byAttack: result.byAttack.map((attack) => ({
          ...attack,
          shots: attack.shots.map(({ shot, ...rest }) => ({
            ...rest,
            shot: { ...shot, hits: shot.hits.filter((hit) => mergedOf(hit) === merged) },
          })),
        })),
      };

/**
 * A case's scenario evaluated, and again on an enemy with less left, through the public API alone:
 * of a beam's merged hits, the one of the pellets the case says.
 */
export const runOf = (fixture: GoldenFixture, scenario: Scenario, merged?: number): Run => {
  const library = libraryWith(fixture);
  const evaluated = (scenario: Scenario) => onlyMerged(evaluate(scenario, library), merged);
  return {
    result: evaluated(scenario),
    again: (left, layer) =>
      evaluated({ ...scenario, enemy: enemyWith(scenario.enemy, left, layer) }),
  };
};
