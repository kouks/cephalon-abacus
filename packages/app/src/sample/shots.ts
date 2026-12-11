import type { SimulationResult } from '@abacus/engine';

type Hit = SimulationResult['trace'][number];

/** A shot: the weapon's own hits at one moment, its pellets, numbered from the run's first. */
export type Shot = { readonly number: number; readonly t: number; readonly hits: readonly Hit[] };

/** The run's shots, in order: extra hits are a module's, not the weapon's. */
export const shotsOf = (trace: readonly Hit[]): readonly Shot[] => {
  const shots: { number: number; t: number; hits: Hit[] }[] = [];
  for (const hit of trace) {
    if (hit.extraOf !== undefined) continue;
    const last = shots.at(-1);
    if (last !== undefined && Math.abs(last.t - hit.t) < 1e-9) last.hits.push(hit);
    else shots.push({ number: shots.length + 1, t: hit.t, hits: [hit] });
  }
  return shots;
};

/** How much of a hit it dealt: all of it, or its share in expected value. */
export const dealtBy = ({ perType, share = 1 }: Hit) =>
  share * [...perType.values()].reduce((sum, value) => sum + value, 0);

/** How many pellets the hits are: in expected value a pellet is traced once for each part it may hit, each a share. */
export const pelletsIn = (hits: readonly Hit[]) =>
  hits.reduce((sum, { share = 1 }) => sum + share, 0);

/** The hits of each pellet, in order: one in a drawn run, one for each part in expected value. */
export const byPellet = (hits: readonly Hit[]): readonly (readonly Hit[])[] =>
  [...new Set(hits.map(({ pellet }) => pellet))].map((pellet) =>
    hits.filter((hit) => hit.pellet === pellet),
  );
