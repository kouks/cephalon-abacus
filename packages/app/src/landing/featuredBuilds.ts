import type { Role } from '@abacus/data/schema/enemy';
import type { Formation } from '@abacus/data/schema/group';

import type { Material } from '@/mods/cards';

import featured from './featured.json';

/** A mod in one of a featured build's slots, as its tile shows it. */
export type FeaturedMod = { readonly name: string; readonly material: Material };

/** A battle group: how it stands, and how many of each role it has, "5 heavy" (ABA-611). */
export type FeaturedGroup = {
  readonly formation: Formation;
  readonly makeUp: readonly { readonly role: Role; readonly words: string }[];
};

/** What a featured build's card shows, worked out ahead of time from its link (ABA-497). */
export type FeaturedBuild = {
  /** The weapon's name, and the label the build was given. */
  readonly name: string;
  readonly label?: string;
  /** "Grineer Clem · level 9999 · Steel Path". */
  readonly target: string;
  /** Absent: one enemy. */
  readonly group?: FeaturedGroup;
  /** Its median run's, worded as the results band words them: a group's time is to clear it. */
  readonly dps: string;
  readonly timeToKill: string;
  /** The mods in the eight numbered slots, in order: null where a slot is empty. */
  readonly mods: readonly (FeaturedMod | null)[];
  /** The link's hash, which `/share` opens. */
  readonly hash: string;
};

/**
 * The featured builds, as `featuredFights.test.ts` checks the engine fights their links. JSON's
 * types are wider than these, so they go through `unknown`: the test holds the file to them.
 */
export const FEATURED_BUILDS = featured as unknown as readonly FeaturedBuild[];
