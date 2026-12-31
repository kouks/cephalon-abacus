import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { Assumptions } from '@/assumptions';
import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import type { Applied, LayeredHit } from '@/resolve/applyHit';
import { applyHit } from '@/resolve/applyHit';
import type { Defence } from '@/resolve/defence';
import { tickHitCap } from '@/resolve/adaptation';
import { tickAttenuation } from '@/resolve/attenuation';
import { gateFactors } from '@/resolve/factors/gateFactors';
import { tickInstanceCap } from '@/resolve/instanceCap';
import { armorMet } from '@/resolve/strips';
import type { Target } from '@/resolve/target';
import type { Factor } from '@/trace/hitTrace';

import { f32Product, product, targetSide, tickLayer } from './tick';

type Meeting = {
  /** The attack as built, with what the statuses on the enemy do to it. */
  readonly built: BuiltAttack;
  readonly target: Target;
  readonly defence: Defence;
};

/** What a tick does to the enemy: its factors and damage on the layer it meets, and on every layer. */
export type TickOnLayers = {
  readonly layer: Layer;
  readonly factors: readonly Factor[];
  readonly damage: number;
  /** What each layer shows and loses, from what the defence has left, and what is left after. */
  readonly applied: Applied;
};

/**
 * A boss's cap on the tick, then a Sentient's on its health, then the most any instance deals: a tick
 * is an instance of its own.
 */
const capsOn = (defence: Defence, damage: number, assumptions: Assumptions): readonly Factor[] => {
  const attenuation = tickAttenuation(defence.attenuation, damage);
  const health = defence.left.health;
  const enemys = [
    ...attenuation,
    ...tickHitCap({ ...defence, health }, damage * product(attenuation)),
  ];
  return [...enemys, ...tickInstanceCap(damage * product(enemys), assumptions)];
};

/**
 * A tick on the enemy as it is (BIBLE §8): the attacker's side, then the enemy's on each layer, on the
 * first layer it has left that the tick's type damages. It wears its layers down as a hit does, on no
 * weak point: what is left of one that breaks shields goes on at 5% (T-52), and in the gate's window
 * 5% of it reaches health (T-49), or all of it if `tickBreakGated` is off.
 */
export const tickOnLayers = (
  dot: DotRule,
  attacker: readonly Factor[],
  { built, target, defence }: Meeting,
): TickOnLayers => {
  const on = (layer: Layer): readonly Factor[] => {
    const at = { ...defence, layer };
    const met = { defence: at, armor: armorMet(at, built) };
    return targetSide(dot, { totals: built.totals, target, met });
  };
  const sides = { overguard: on('overguard'), shield: on('shield'), health: on('health') };
  const raw = (layer: Layer) => f32Product(attacker) * product(sides[layer]);
  const capOn = (layer: Layer) => capsOn({ ...defence, layer }, raw(layer), built.assumptions);
  const damageOn = (layer: Layer) => raw(layer) * product(capOn(layer));
  const hitOf = (layer: Layer) => new Map([[dot.dealsAs, damageOn(layer)]]);
  const layered: LayeredHit = {
    overguard: hitOf('overguard'),
    shield: hitOf('shield'),
    health: hitOf('health'),
  };
  const { breakShownInOwnTerms, tickBreakGated } = built.assumptions;
  const isGated = defence.gated === true;
  const options = {
    isWeakPoint: !tickBreakGated,
    isShownInOwnTerms: breakShownInOwnTerms,
    isGated,
  };
  const layer = tickLayer(dot, defence);
  const gate = gateFactors(
    [dot.dealsAs],
    { defence, armor: armorMet(defence, built) },
    !tickBreakGated,
  );
  return {
    layer,
    factors: [...attacker, ...sides[layer], ...capOn(layer), ...gate],
    damage: damageOn(layer) * product(gate),
    applied: applyHit(defence.left, layered, options),
  };
};
