import type { Library } from '@abacus/data/load/library';

import { aroundOf } from './around';
import { placedOn } from './events';
import type { Context } from './fighting';
import { foeNow, foeOf, withFoe } from './foes';
import { fusesLit } from './fuse';
import type { PelletHit } from './pellet';
import { procsAdded } from './procsAdded';
import { pulsesStarted } from './pulse';
import { rampsAfter } from './ramp';
import type { Handled } from './reached';
import { firstTicks } from './ticking';

/** A status of an elemental damage type: Heat's, or a combined one's such as Viral's. */
const isElemental = (status: string, { damageTypes }: Pick<Library, 'damageTypes'>) =>
  [...damageTypes.values()].some(
    ({ proc, group }) => proc === status && (group === 'primary' || group === 'secondary'),
  );

const spreadOf = ({ built }: PelletHit) => ({
  share: built.stats.statusSpread?.value ?? 0,
  radius: built.stats.statusSpreadRadius?.value ?? 0,
});

/** The farthest any of a hit's statuses reach, 0 where none does. */
const reachOf = (hit: PelletHit) => {
  const { share, radius } = spreadOf(hit);
  const inflicted = (hit.hit.trace.inflicted ?? []).map(({ reach = 0 }) => reach);
  return Math.max(share > 0 ? radius : 0, ...inflicted);
};

/**
 * What of a hit reaches an enemy some metres from the one it hit: its elemental statuses, at Melee
 * Influence's share, and the stacks modules inflicted that reach that far (BIBLE §18).
 */
const reachingOf = (hit: PelletHit, away: number, library: Library): readonly PelletHit[] => {
  const { share, radius } = spreadOf(hit);
  const { trace } = hit.hit;
  const procs = share > 0 && radius >= away ? trace.procs : [];
  const elemental = procs.filter(({ status }) => isElemental(status, library));
  const dots = trace.dots.filter(({ status }) => elemental.some((proc) => proc.status === status));
  const inflicted = (trace.inflicted ?? []).filter(({ reach = 0 }) => reach >= away);
  const of = (change: object, amount: number) => ({
    ...hit,
    amount,
    hit: { ...hit.hit, trace: { ...trace, procs: [], dots: [], inflicted: [], ...change } },
  });
  return [
    ...(elemental.length > 0 ? [of({ procs: elemental, dots }, hit.amount * share)] : []),
    ...(inflicted.length > 0 ? [of({ inflicted }, hit.amount)] : []),
  ];
};

type Spread = { readonly enemy: number; readonly hits: readonly PelletHit[]; readonly at: number };

/** Statuses landing on an enemy with no hit of their own: their ticks, pulses, fuses and ramps. */
const spreadOn = (context: Context, { state, next }: Handled, { enemy, hits, at }: Spread) => {
  const now = foeNow(state, enemy);
  const { fight } = foeOf(context, enemy);
  const before = { ...now.enemy, at };
  const [first] = hits;
  if (first === undefined) return { state, next };
  const statuses = procsAdded(
    before,
    { hits, scale: first.built.stats.statusDuration.value },
    fight,
  );
  const landing = { ...fight, assumptions: first.built.assumptions };
  const after = { ...before, statuses, ramps: rampsAfter(before, statuses, landing) };
  const started = pulsesStarted(after, now.pulsing);
  const ticks = hits.flatMap((hit) => firstTicks(hit, { at, target: fight.target }));
  return {
    state: withFoe(state, enemy, { enemy: after, pulsing: started.pulsing }),
    next: [...next, ...placedOn(enemy, [...ticks, ...started.next, ...fusesLit(after)])],
  };
};

type Spreading = {
  readonly from: number;
  readonly hits: readonly PelletHit[];
  readonly at: number;
};

/**
 * A pull's statuses that reach the other enemies around the one it hit (BIBLE §18): Melee
 * Influence's elemental statuses within 20 m, and Secondary Cryogenic's Cold within 15 m. They land
 * as the hit's own would, their DoTs seeded by it, on no hit of their own, so stacks they bring to
 * their most go off on their fuse, not at once [shortcut].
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
