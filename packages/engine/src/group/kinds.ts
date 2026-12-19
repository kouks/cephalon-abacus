import type { RosterEntry } from '@abacus/data/schema/group';

/**
 * How many of each kind a group of `count` holds (BIBLE §18): the counts first, and what they leave
 * shared out by share, by largest remainder, the earlier on a tie. Counts past the group, as a roster
 * still being written may have, leave the shares none.
 */
export const countsOf = (roster: readonly RosterEntry[], count: number): Map<string, number> => {
  const counts = new Map<string, number>();
  const add = (id: string, more: number) => counts.set(id, (counts.get(id) ?? 0) + more);
  const shared = roster.flatMap((each) => ('share' in each ? [each] : []));
  for (const each of roster) if ('count' in each) add(each.id, each.count);
  const left = Math.max(0, count - [...counts.values()].reduce((sum, each) => sum + each, 0));
  const total = shared.reduce((sum, { share }) => sum + share, 0);
  const exact = shared.map(({ id, share }) => ({ id, exact: (left * share) / total }));
  for (const { id, exact: each } of exact) add(id, Math.floor(each));
  const short = left - exact.reduce((sum, { exact: each }) => sum + Math.floor(each), 0);
  const byRemainder = [...exact.entries()].sort(
    ([a, { exact: x }], [b, { exact: y }]) => y - Math.floor(y) - (x - Math.floor(x)) || a - b,
  );
  for (const [, { id }] of byRemainder.slice(0, short)) add(id, 1);
  return counts;
};

/**
 * The kinds dealt evenly over a group's places in order: each place to the kind furthest behind
 * its share so far, the earlier on a tie, so every stretch of places, and so every pack, gets its mix.
 */
export const evenDeal = (counts: ReadonlyMap<string, number>): string[] => {
  const all = [...counts.values()].reduce((sum, each) => sum + each, 0);
  const dealt = new Map<string, number>();
  return Array.from({ length: all }, (_, index) => {
    const behind = ([id, count]: [string, number]) =>
      (count * (index + 1)) / all - (dealt.get(id) ?? 0);
    const left = [...counts].filter(([id, count]) => (dealt.get(id) ?? 0) < count);
    const [next] = left.reduce((best, each) => (behind(each) > behind(best) ? each : best));
    dealt.set(next, (dealt.get(next) ?? 0) + 1);
    return next;
  });
};

/** A draw's whole number below `under`. */
const below = (under: number, draw: () => number) =>
  Math.min(Math.floor(draw() * under), under - 1);

/**
 * The even deal for a run (BIBLE §18): turned by a random step, then each pack shuffled, so which
 * kind stands where changes from run to run and every pack keeps its mix.
 */
export const drawnDeal = (
  even: readonly string[],
  packs: readonly number[],
  draw: () => number,
) => {
  const turn = below(even.length, draw);
  const kinds = [...even.slice(turn), ...even.slice(0, turn)];
  const members = (pack: number) => packs.flatMap((each, index) => (each === pack ? [index] : []));
  for (const pack of new Set(packs)) {
    const places = members(pack);
    for (let index = places.length - 1; index > 0; index -= 1) {
      const [here, there] = [places[index] ?? 0, places[below(index + 1, draw)] ?? 0];
      [kinds[here], kinds[there]] = [kinds[there] ?? '', kinds[here] ?? ''];
    }
  }
  return kinds;
};
