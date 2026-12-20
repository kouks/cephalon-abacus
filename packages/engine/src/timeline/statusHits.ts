import type { Proc } from '@abacus/data/schema/status';

import type { Combo } from '@/build/combo';
import type { Roller } from '@/resolve/roller';

import type { PelletHit } from './pellet';

/**
 * How many of some hits add to the count: each, unless a riven leaves them a chance to (ABA-612).
 * shortcut: one that adds none doesn't start the timer again, as no page or reading says.
 */
export const gainingOf = ({ gain }: Combo, hits: number, roller: Roller): number =>
  gain === undefined ? hits : roller.count(hits * gain);

/**
 * The combo hits a status adds each time it is applied and each time it deals damage: Relentless
 * Combination's +1 for every Slash proc and every Bleed tick after it, at its chance (its page,
 * ABA-506). Each is a hit, so it gets the combo count chance too (True Punishment, its page).
 */
export const statusHits = (rules: Combo, procs: readonly Proc[], roller: Roller): number => {
  const { onStatus, gain = 1 } = rules;
  if (onStatus === undefined) return 0;
  const share = procs.reduce(
    (sum, { status, count }) => sum + count * (onStatus.get(status) ?? 0),
    0,
  );
  const hits = roller.count(share * gain);
  return hits + roller.count(hits * rules.chance);
};

/**
 * A hit's combo points: its attack's (a stance hit's own), one more with the combo chance, and those
 * its procs add as they land, as much of each as the pellet is.
 */
export const pointsOf = (rules: Combo, { amount, built, hit }: PelletHit, roller: Roller) =>
  amount *
    gainingOf(rules, 1, roller) *
    ((built.attack.comboPoints ?? 1) + roller.count(rules.chance)) +
  statusHits(
    rules,
    hit.trace.procs.map((proc) => ({ ...proc, count: amount * proc.count })),
    roller,
  );
