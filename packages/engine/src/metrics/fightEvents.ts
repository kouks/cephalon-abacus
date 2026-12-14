import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { Source } from '@/build/types';
import type { Fought } from '@/timeline/fight';
import type { LeftAt } from '@/timeline/record';

/**
 * What happened in a fight, and when (BIBLE §9). A reload, and an Incarnon swap, which the gun can't
 * fire through either (BIBLE §14), last until they end, or the fight does.
 */
export type FightEvent =
  | { readonly kind: 'reload'; readonly t: number; readonly until: number }
  | { readonly kind: 'kill'; readonly t: number }
  /** An ability cast: a module's (Resupply's in place of a reload), or one at the cast rate. */
  | { readonly kind: 'cast'; readonly t: number; readonly source?: Source }
  | { readonly kind: 'swap'; readonly t: number; readonly until: number; readonly toForm: boolean }
  | { readonly kind: 'break'; readonly t: number; readonly layer: Layer }
  | { readonly kind: 'death'; readonly t: number };

/** A layer breaks when what it had left goes to none; health's is the death. */
const breaksOf = (layers: readonly LeftAt[]): readonly FightEvent[] =>
  layers
    .slice(1)
    .flatMap(({ at, left }, index) =>
      (['overguard', 'shield'] as const)
        .filter((layer) => left[layer] <= 0 && (layers[index]?.left[layer] ?? 0) > 0)
        .map((layer) => ({ kind: 'break' as const, t: at, layer })),
    );

const sourceOf = ({ source }: { readonly source?: Source }) =>
  source === undefined ? {} : { source };

/** Reloads, kills elsewhere and casts. A reload that takes no time, a cast's in its place, isn't one. */
const happenedOf = ({ happened }: Fought, lasted: number): readonly FightEvent[] =>
  happened.flatMap((event, index): readonly FightEvent[] => {
    const t = event.at;
    if (event.kind === 'kill') return [{ kind: 'kill', t }];
    if (event.kind === 'cast') return [{ kind: 'cast', t, ...sourceOf(event) }];
    if (event.kind !== 'reloadStart') return [];
    const until = happened.slice(index + 1).find(({ kind }) => kind === 'reloadEnd')?.at ?? lasted;
    return until > t ? [{ kind: 'reload', t, until }] : [];
  });

/** Everything that happened in a fight that lasted this long, in time order. */
export const eventsOf = (fought: Fought, lasted: number): readonly FightEvent[] =>
  [
    ...happenedOf(fought, lasted),
    ...fought.swaps.map(({ at, until, toForm }) => ({
      kind: 'swap' as const,
      t: at,
      until: Math.min(until, lasted),
      toForm,
    })),
    ...breaksOf(fought.layers),
    ...(fought.diedAt === undefined ? [] : [{ kind: 'death' as const, t: fought.diedAt }]),
  ].sort((one, other) => one.t - other.t);
