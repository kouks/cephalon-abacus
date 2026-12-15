import type { Attack } from '@abacus/data/schema/attack';

import type { Loadout } from '@/build/loadout';
import { stanceAttackOf } from '@/build/stanceHit';
import type { TimedCombo } from '@/metrics/comboOf';
import { swingSeconds } from '@/metrics/stanceCombo';

import { comboSetupOf } from './combo';
import type { Cycle } from './cycle';
import type { Fighting, Setup } from './fighting';
import type { Aimed } from './strikes';
import { strikesOf } from './strikes';

type Swinging = { readonly attack: Attack; readonly aimed: Aimed; readonly combo: TimedCombo };

/**
 * A stance combo in a fight (BIBLE §12): each swing a shot of its hits, the firing mode's attack at
 * each, followed by its own time, its delay. None for a weapon without a combo counter.
 */
export const stanceSwingsOf = (loadout: Loadout, cycle: Cycle, swinging: Swinging) => {
  const { attack, aimed, combo } = swinging;
  const each = combo.swings.map(({ hits }) =>
    comboSetupOf(loadout, (at) =>
      hits.flatMap((hit) =>
        strikesOf({ ...at, stance: hit }, stanceAttackOf(attack, hit, loadout.weapon), aimed),
      ),
    ),
  );
  if (each.some((swing) => swing === undefined)) return undefined;
  const delays = swingSeconds({ loadout, attack }, combo) ?? [];
  return {
    swings: {
      each: each.flatMap((swing) => swing ?? []),
      restarts: () => loadout.assumptions.heavyRestartsCombo,
      delays,
    },
    cycle: { ...cycle, delay: delays[0] ?? cycle.delay },
  };
};

/** The cycle a swing goes on by: the firing mode's, with the swing's own delay if a stance's. */
export const swingCycle = ({ swings, cycle }: Pick<Setup, 'swings' | 'cycle'>, state: Fighting) => {
  const delay = swings?.delays[state.swing ?? 0];
  return delay === undefined ? cycle : { ...cycle, delay };
};

/**
 * The swing after a shot: the combo's next, round and round, or its first after a heavy attack, if
 * `heavyRestartsCombo` (T-68).
 */
export const swingAfter = ({ swings }: Pick<Setup, 'swings'>, state: Fighting) => {
  if (swings === undefined) return {};
  const swing = state.swing ?? 0;
  if (state.heavyNext === true || state.heavyNext === 'tennokai') {
    return { swing: swings.restarts() ? 0 : swing };
  }
  return { swing: (swing + 1) % swings.each.length };
};
