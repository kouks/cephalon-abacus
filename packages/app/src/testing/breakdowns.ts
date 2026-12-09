import type { HitTrace, SimulationResult } from '@abacus/engine';

import { namesIn } from '@/format/names';
import type { NameOf } from '@/format/warnings';

import { library } from './library';

/** Names from the library, as the screens give them. */
export const libraryNameOf: NameOf = namesIn(library);

/** Each traced shot: its pellets, and the extra hits it made, in the order they fired. */
export const shotsOf = ({ trace }: SimulationResult) =>
  [...new Set(trace.map(({ t }) => t))].map((t) => {
    const at = trace.filter((hit) => hit.t === t);
    return {
      t,
      pellets: at.filter(({ extraOf }) => extraOf === undefined),
      extras: at.filter(({ extraOf }) => extraOf !== undefined),
    };
  });

/** The first traced shot whose pellets something is true of. */
export const shotWith = (fight: SimulationResult, has: (pellet: HitTrace) => boolean) => {
  const shots = shotsOf(fight);
  const index = Math.max(
    shots.findIndex(({ pellets }) => pellets.some(has)),
    0,
  );
  return { ...shots[index], title: `Shot ${String(index + 1)}` };
};
