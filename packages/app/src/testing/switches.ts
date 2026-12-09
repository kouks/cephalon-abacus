import type { Switched } from '@/conditions/conditionals';
import { evaluateNow } from '@/engine/evaluateNow';

import { library } from './library';
import { scenarioOf } from './scenario';

export type Build = {
  readonly weaponId: string;
  readonly moduleIds: readonly string[];
  readonly evolutions?: readonly string[];
};

/** The switches the engine lists for a build of real items, in the trace of its first hit. */
export const switchesOf = ({
  weaponId,
  moduleIds,
  evolutions = [],
}: Build): readonly Switched[] => {
  const { byAttack } = evaluateNow(
    scenarioOf({
      weaponId,
      modules: moduleIds.map((moduleId) => ({ moduleId })),
      evolutions: [...evolutions],
    }),
    library,
  );
  return byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];
};
