import type { DamageType } from '@abacus/data/schema/damageType';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import { LAYERS } from '@abacus/data/schema/damageTypeRule';

import { breakShown, partLost } from './parts';
import type { Dealt, Step } from './shown';
import { dealtOf } from './shown';

/** What an enemy has left of each layer. */
export type LayersLeft = Readonly<Record<Layer, number>>;

/** One hit's damage per type on each layer, as if it met that layer alone. */
export type LayeredHit = Readonly<Record<Layer, ReadonlyMap<DamageType, number>>>;

export type { Dealt };

export type Applied = {
  readonly dealt: readonly Dealt[];
  readonly left: LayersLeft;
  /** What the part it landed on has left, where the part has health of its own (BIBLE §11). */
  readonly partLeft?: number;
};

/** Of what is left of a hit that breaks shields, this share reaches health (BIBLE §10, T-38). */
export const SHIELD_GATE = 0.05;

type Options = {
  /** Weak points bypass the shield gate (BIBLE §10). */
  readonly isWeakPoint: boolean;
  /** The assumption `breakShownInOwnTerms` (T-47). */
  readonly isShownInOwnTerms: boolean;
  /**
   * The shields broke under 0.1 s ago: the hit meets them though none is left, so what of it is
   * not on a weak point reaches health at 5% (BIBLE §10, T-49).
   */
  readonly isGated: boolean;
  /** What the part it lands on has left, where the part has health of its own. */
  readonly partLeft?: number | undefined;
};

type Context = { readonly hit: LayeredHit; readonly options: Options };

/** How much of a type still has to land, and the layer it last broke through. */
type Share = { readonly share: number; readonly brokeAt?: Layer };

type Carry = ReadonlyMap<DamageType, Share>;

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

/** What is left of a hit that breaks a layer goes on: all of it, but 5% past shields. */
const passOn = (layer: Layer, { isWeakPoint }: Options) =>
  layer === 'shield' && !isWeakPoint ? SHIELD_GATE : 1;

/** The types that hit a layer wear it down; those that skip it (Toxin, shields) go on as they are. */
const meet = (
  layer: Layer,
  carry: Carry,
  { hit, options, left }: Context & { readonly left: number },
) => {
  const damageOf = (type: DamageType, { share }: Share) => share * (hit[layer].get(type) ?? 0);
  const entries = [...carry];
  const total = sum(entries.map(([type, share]) => damageOf(type, share)));
  const isBroken = layer !== 'health' && total > left;
  const rest = isBroken ? (1 - left / total) * passOn(layer, options) : 0;
  const next: Carry = new Map(
    entries.map(([type, entry]): [DamageType, Share] =>
      damageOf(type, entry) > 0
        ? [type, { share: entry.share * rest, brokeAt: layer }]
        : [type, entry],
    ),
  );
  const wentOn = isBroken ? (total - left) * passOn(layer, options) : 0;
  return { total, applied: Math.min(total, left), next, wentOn };
};

const throughBreaksOf = (layer: Layer, carry: Carry, hit: LayeredHit) => {
  const byLayer = new Map<Layer, number>();
  for (const [type, { share, brokeAt }] of carry) {
    if (brokeAt === undefined) continue;
    byLayer.set(brokeAt, (byLayer.get(brokeAt) ?? 0) + share * (hit[layer].get(type) ?? 0));
  }
  return byLayer;
};

/**
 * A layer that is gone is skipped, but for shields in the gate's window. Health is always met. The
 * hit's damage on a layer that isn't met is never read, so `dealtOnLayers` resolves none (ABA-498).
 */
export const isMet = (layer: Layer, left: number, { isGated }: Pick<Options, 'isGated'>) =>
  layer === 'health' || left > 0 || (layer === 'shield' && isGated);

/**
 * A part with health of its own loses what health shows for hits on it, so a helmet breaks only once
 * the shields are gone (T-7), and the hit that breaks it shows 2 × the hit − what it had left (T-43).
 */
const onPart = (applied: Applied, partLeft: number | undefined): Applied => {
  if (partLeft === undefined) return applied;
  const lost = partLost(applied.dealt);
  if (partLeft <= 0 || lost < partLeft)
    return { ...applied, partLeft: Math.max(partLeft - lost, 0) };
  const dealt = applied.dealt.map((entry) =>
    entry.layer === 'health' && entry.shown !== undefined
      ? { ...entry, shown: breakShown(entry.shown, partLeft) }
      : entry,
  );
  return { ...applied, dealt, partLeft: 0 };
};

/**
 * One hit on an enemy's layers, in order: Overguard, shields, health (BIBLE §10). A layer that is gone
 * is skipped; a hit that breaks one goes on with what is left of it.
 */
export const applyHit = (left: LayersLeft, hit: LayeredHit, options: Options): Applied => {
  let carry: Carry = new Map([...hit.health.keys()].map((type) => [type, { share: 1 }]));
  const remaining: Record<Layer, number> = { ...left };
  const steps: Step[] = [];
  for (const layer of LAYERS) {
    if (!isMet(layer, remaining[layer], options)) continue;
    const throughBreaks = throughBreaksOf(layer, carry, hit);
    const met = meet(layer, carry, { hit, options, left: remaining[layer] });
    remaining[layer] -= met.applied;
    const { total: damage, applied, wentOn } = met;
    const isGated = layer === 'shield' && options.isGated;
    steps.push({ layer, damage, applied, wentOn, throughBreaks, isGated });
    carry = met.next;
  }
  const applied = { dealt: dealtOf(steps, options.isShownInOwnTerms), left: remaining };
  return onPart(applied, options.partLeft);
};
