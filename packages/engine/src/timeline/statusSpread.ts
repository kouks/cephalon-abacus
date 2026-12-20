import type { Library } from '@abacus/data/load/library';

import { aroundOf } from './around';
import type { EnemyState } from './enemyState';
import { placedOn } from './events';
import type { Context } from './fighting';
import { foeNow, foeOf } from './foes';
import { atTheirMost } from './fuse';
import type { Fight, PelletHit } from './pellet';
import { procsAdded } from './procsAdded';
import { rampsAfter } from './ramp';
import type { Handled } from './reached';
import { type Landing, settled } from './settled';
import { firstTicks } from './ticking';

/** A status of an elemental damage type: Heat's, or a combined one's such as Viral's. */
const isElemental = (status: string, { damageTypes }: Pick<Library, 'damageTypes'>) =>
  [...damageTypes.values()].some(
    ({ proc, group }) => proc === status && (group === 'primary' || group === 'secondary'),
  );

const isCold = (status: string, { damageTypes }: Pick<Library, 'damageTypes'>) =>
  damageTypes.get('cold')?.proc === status;

/** The statuses that reach the enemies around: which, what share of them, and how far. */
const spreadsOf = ({ built: { stats } }: PelletHit) => {
  const radius = stats.statusSpreadRadius?.value ?? 0;
  return [
    { spreads: isElemental, share: stats.statusSpread?.value ?? 0, radius },
    { spreads: isCold, share: stats.coldSpread?.value ?? 0, radius },
  ].filter(({ share }) => share > 0);
};

/** The farthest any of a hit's statuses reach, 0 where none does. */
const reachOf = (hit: PelletHit) => {
  const inflicted = (hit.hit.trace.inflicted ?? []).map(({ reach = 0 }) => reach);
  return Math.max(0, ...spreadsOf(hit).map(({ radius }) => radius), ...inflicted);
};

/**
 * What of a hit reaches an enemy some metres from the one it hit: its elemental statuses, at Melee
 * Influence's share, or its Cold, at Shivering Contagion's, and the stacks modules inflicted that
 * reach that far (BIBLE §18).
 */
const reachingOf = (hit: PelletHit, away: number, library: Library): readonly PelletHit[] => {
  const { trace } = hit.hit;
  const inflicted = (trace.inflicted ?? []).filter(({ reach = 0 }) => reach >= away);
  const of = (change: object, amount: number) => ({
    ...hit,
    amount,
    hit: { ...hit.hit, trace: { ...trace, procs: [], dots: [], inflicted: [], ...change } },
  });
  const spread = spreadsOf(hit)
    .filter(({ radius }) => radius >= away)
    .flatMap(({ spreads, share }) => {
      const procs = trace.procs.filter(({ status }) => spreads(status, library));
      const dots = trace.dots.filter(({ status }) => spreads(status, library));
      return procs.length > 0 ? [of({ procs, dots }, hit.amount * share)] : [];
    });
  return [...spread, ...(inflicted.length > 0 ? [of({ inflicted }, hit.amount)] : [])];
};

type Spread = { readonly enemy: number; readonly hits: readonly PelletHit[]; readonly at: number };

/**
 * Statuses landing on an enemy one hit's at a time, as a pull's do: stacks they bring to their most
 * go off there at once, and those after them start anew (BIBLE §8).
 */
const spreadIn = (before: EnemyState, hits: readonly PelletHit[], fight: Fight) =>
  hits.reduce<Landing['pulled']>(
    (sofar, hit) => {
      const { stats, assumptions } = hit.built;
      const landed = { hits: [hit], scale: stats.statusDuration.value };
      const statuses = procsAdded(sofar.state, landed, fight);
      const ramps = rampsAfter(sofar.state, statuses, { ...fight, assumptions });
      const off = atTheirMost({ ...sofar.state, statuses, ramps }, fight);
      return {
        state: off.state,
        hits: [...sofar.hits, ...off.hits],
        ticks: [...sofar.ticks, ...off.ticks],
        bursts: [...sofar.bursts, ...off.bursts],
      };
    },
    { state: before, hits: [], ticks: [], bursts: [] },
  );

/** Statuses landing on an enemy with no hit of their own, and what follows: their first ticks too. */
const spreadOn = (context: Context, { state, next }: Handled, { enemy, hits, at }: Spread) => {
  if (hits.length === 0) return { state, next };
  const { fight } = foeOf(context, enemy);
  const before = { ...foeNow(state, enemy).enemy, at };
  const pulled = spreadIn(before, hits, fight);
  const after = settled(context, state, { before, pulled, at, enemy });
  const ticks = hits.flatMap((hit) => firstTicks(hit, { at, target: fight.target }));
  return { state: after.state, next: [...next, ...after.next, ...placedOn(enemy, ticks)] };
};

type Spreading = {
  readonly from: number;
  readonly hits: readonly PelletHit[];
  readonly at: number;
};

/**
 * A pull's statuses that reach the other enemies around the one it hit (BIBLE §18): Melee
 * Influence's elemental statuses within 20 m, Shivering Contagion's Cold within 6 m, and Secondary
 * Cryogenic's within 15 m. They land as the hit's own would, their DoTs seeded by it, on no hit of
 * their own.
 */
export const statusesSpread = (context: Context, handled: Handled, spreading: Spreading) => {
  const { from, hits, at } = spreading;
  const reach = Math.max(0, ...hits.map(reachOf));
  if (reach === 0 || context.foes.length < 2) return handled;
  const { place: centre, fight } = foeOf(context, from);
  return aroundOf(context, handled.state, { from, reach }).reduce((sofar, enemy) => {
    const { place } = foeOf(context, enemy);
    const away = Math.hypot(place.x - centre.x, place.y - centre.y);
    const reaching = hits.flatMap((hit) => reachingOf(hit, away, fight.library));
    return spreadOn(context, sofar, { enemy, hits: reaching, at });
  }, handled);
};
