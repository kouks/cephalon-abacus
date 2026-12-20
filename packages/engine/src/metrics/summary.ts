import { type GroupSummary, groupSummaryOf } from './groupTally';
import type { DamageSource, Sums, Tally, UpThing } from './tally';
import { sumInto } from './tally';

export type { GroupSummary } from './groupTally';
export type { DamageSource, UpThing } from './tally';

/**
 * A fight all told (BIBLE §9): in Monte Carlo, every run's together, so a longer run counts for more.
 */
export type Summary = {
  /** Each source's share of the damage, the most first. */
  readonly sources: readonly (DamageSource & { readonly share: number })[];
  /** Each crit tier's share of the weapon's own hits, extra hits aside, the lowest first. */
  readonly crits: readonly { readonly tier: number; readonly share: number }[];
  /**
   * Each status on the enemy, switch that earns stacks and buff held: the share of the fight it was up, and its
   * stacks on average while up, the longest up first. In expected value, as likely as it was up.
   */
  readonly uptime: readonly (UpThing & { readonly share: number; readonly stacks: number })[];
  /** A group's kinds, and what the target and the others took (BIBLE §18). Absent: one enemy. */
  readonly group?: GroupSummary;
};

const pooled = <What>(all: readonly Sums<What>[]): Sums<What> => {
  const sums = new Map<string, { readonly what: What; readonly value: number }>();
  for (const each of all)
    for (const [key, { what, value }] of each) sumInto(sums, [key, what], value);
  return sums;
};

/** Each one's share of their total. */
const sharesOf = <What>(sums: Sums<What>) => {
  const total = [...sums.values()].reduce((sum, { value }) => sum + value, 0);
  return [...sums.values()].map(({ what, value }) => ({
    what,
    share: total > 0 ? value / total : 0,
  }));
};

/** Every run's sums together, as shares. */
export const summaryOf = (tallies: readonly Tally[]): Summary => {
  const lasted = tallies.reduce((sum, tally) => sum + tally.lasted, 0);
  const stacks = pooled(tallies.map((tally) => tally.stacks));
  const groups = tallies.flatMap(({ group }) => group ?? []);
  const up = [...pooled(tallies.map((tally) => tally.up))].filter(([, { value }]) => value > 0);
  return {
    sources: sharesOf(pooled(tallies.map((tally) => tally.sources)))
      .map(({ what, share }) => ({ ...what, share }))
      .sort((one, other) => other.share - one.share),
    crits: sharesOf(pooled(tallies.map((tally) => tally.tiers)))
      .map(({ what: tier, share }) => ({ tier, share }))
      .sort((one, other) => one.tier - other.tier),
    uptime: up
      .map(([key, { what, value }]) => ({
        ...what,
        share: lasted > 0 ? value / lasted : 0,
        stacks: (stacks.get(key)?.value ?? 0) / value,
      }))
      .sort((one, other) => other.share - one.share),
    ...(groups.length > 0 && { group: groupSummaryOf(groups) }),
  };
};
