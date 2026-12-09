import type { Switched } from '@/conditions/conditionals';
import { evaluateNow } from '@/engine/evaluateNow';

import { library } from './library';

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
    {
      build: {
        weaponId,
        modules: moduleIds.map((moduleId) => ({ moduleId })),
        evolutions: [...evolutions],
        conditionals: { all: 'on', overrides: [] },
        elementOrder: [],
      },
      enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
      aim: { head: 0, body: 1, missBy: 0 },
      distance: 10,
      duration: 20,
      mode: 'expected',
    },
    library,
  );
  return byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];
};

/** What a source does: its module's description, from the library. */
export const linesOf = (sourceId: string) => library.modules.get(sourceId)?.description ?? [];
