import type { Landed } from './onRecord';
import { damageOf, tickDamageOf } from './series';

/** Slack for what a layer rounds. */
const EPSILON = 1e-6;

/** How many hits and ticks had landed before an event. */
export type Before = { readonly hits: number; readonly ticks: number };

/** Each enemy's damage from what landed since, by its place among them. */
const dealtSince = ({ hits, ticks, hitsOn, ticksOn }: Landed, before: Before) => {
  const dealt = new Map<number | undefined, number>();
  const add = (enemy: number | undefined, damage: number) =>
    dealt.set(enemy, (dealt.get(enemy) ?? 0) + damage);
  hits.slice(before.hits).forEach((hit, at) => add(hitsOn[before.hits + at], damageOf(hit)));
  ticks
    .slice(before.ticks)
    .forEach((tick, at) => add(ticksOn[before.ticks + at], tickDamageOf(tick)));
  return dealt;
};

/**
 * Marks each hit and tick an event landed with how much of it its enemy's layers lost, all an event
 * lands on one enemy alike: the rest is overkill, which a group's damage leaves out (BIBLE §18).
 */
export const markKept = (landed: Landed, before: Before, lost: readonly number[]) => {
  const { hits, ticks, hitsOn, ticksOn } = landed;
  const dealt = dealtSince(landed, before);
  const keptOf = (enemy = 0) => {
    const all = dealt.get(enemy) ?? 0;
    const kept = all > 0 ? (lost[enemy] ?? 0) / all : 1;
    return Math.abs(kept - 1) < EPSILON ? undefined : kept;
  };
  hits.slice(before.hits).forEach((hit, index) => {
    const at = before.hits + index;
    const kept = keptOf(hitsOn[at]);
    if (kept !== undefined) hits[at] = { ...hit, kept };
  });
  ticks.slice(before.ticks).forEach((tick, index) => {
    const at = before.ticks + index;
    const kept = keptOf(ticksOn[at]);
    if (kept !== undefined) ticks[at] = { ...tick, kept };
  });
};
