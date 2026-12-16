import type { Module } from '@/schema/module';
import { USER_PREFIX } from '@/schema/primitives';

/** What makes a riven: what it fits, its polarity and drain, and its stats, exact and as shown. */
export type RivenParts = Pick<Module, 'compat' | 'effects'> &
  Partial<Pick<Module, 'polarity' | 'drain' | 'description'>>;

/** FNV-1a, 32 bits, as hex: a short hash, the same in every browser, with no crypto. */
const fnv1a = (text: string) => {
  let hash = 0x811c9dc5;
  for (let at = 0; at < text.length; at += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
};

/** A value as JSON with its keys sorted, so two objects alike write alike. */
const canonical = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value !== 'object' || value === null) return JSON.stringify(value);
  const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1));
  return `{${entries.map(([key, each]) => `${JSON.stringify(key)}:${canonical(each)}`).join(',')}}`;
};

/** A list in an order of its own, whatever order it was typed in. */
const sorted = (list: readonly unknown[] = []) => list.map(canonical).sort();

/**
 * A riven's id, from what makes it and not its name: the same riven has the same id in every
 * browser, and two that differ in a value never share one (ABA-509). Its name, game version and
 * source are left out, so a riven checked again or named another way is still the same.
 */
export const rivenIdOf = ({ compat, effects, polarity, drain, description }: RivenParts) => {
  const parts = {
    slots: sorted(compat.slots),
    classes: sorted(compat.classes),
    families: sorted(compat.families),
    polarity: polarity ?? null,
    drain: drain ?? null,
    effects: sorted(effects),
    lines: sorted(description),
  };
  return `${USER_PREFIX}riven-${fnv1a(canonical(parts))}`;
};
