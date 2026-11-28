import type { Defence } from '@/resolve/defence';
import { layerLeft } from '@/resolve/defence';
import { tickOnLayers } from '@/resolve/dot/tickOnLayers';
import { withTaken } from '@/resolve/taken';
import type { TickTrace } from '@/trace/hitTrace';

import { afterBreaks } from './breakProcs';
import { brokenBy } from './broken';
import type { EnemyState } from './enemyState';
import { takenFrom } from './enemyState';
import type { Fight } from './pellet';
import { leftAfter } from './pellet';
import type { Ticking } from './ticking';

/**
 * One tick of a DoT proc, or a pulse, on the enemy as it is when the tick lands (BIBLE §8): with the
 * Viral, Magnetic and Corrosive stacks on it then, on the first layer it has left that the tick's type
 * damages, wearing its layers down as `tickOnLayers` says.
 */
export const landTick = (state: EnemyState, proc: Ticking, fight: Fight) => {
  const built = withTaken(proc.built, takenFrom(state, fight.library));
  const defence: Defence = { ...fight.defence, left: state.left, layer: layerLeft(state.left) };
  const { layer, factors, damage, applied } = tickOnLayers(proc.dot, proc.attacker, {
    built,
    target: fight.target,
    defence,
  });
  const { dot, share, seed, stacks } = proc;
  const tick: TickTrace = {
    t: state.at,
    status: dot.status,
    share,
    seed,
    stacks,
    factors,
    damage,
    layer,
  };
  const outcomes = [[share, applied.left]] as const;
  const landed = { ...state, left: leftAfter(state.left, outcomes) };
  const after = afterBreaks(landed, brokenBy(state.left, outcomes), { built: proc.built, fight });
  return { state: after.state, ticks: [tick, ...after.ticks] };
};
