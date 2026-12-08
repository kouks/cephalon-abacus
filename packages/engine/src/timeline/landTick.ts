import type { BuiltAttack } from '@/build/buildAttack';
import type { Defence } from '@/resolve/defence';
import type { TickOnLayers } from '@/resolve/dot/tickOnLayers';
import { tickOnLayers } from '@/resolve/dot/tickOnLayers';
import { withTaken } from '@/resolve/taken';
import type { TickTrace } from '@/trace/hitTrace';

import { adaptedAfter } from './adapt';
import { afterBreaks } from './breakProcs';
import { bothBroken, brokenBy, leftAfter, NOTHING_BROKEN } from './broken';
import type { EnemyState } from './enemyState';
import { takenFrom } from './enemyState';
import { branchesOf, opened } from './gate';
import type { Fight } from './pellet';
import type { Ticking } from './ticking';

type Traced = { readonly at: number; readonly share: number; readonly onLayers: TickOnLayers };

/** The tick as the trace has it, as much of one as it is where it lands. */
const traceOf = (proc: Ticking, { at, share, onLayers }: Traced): TickTrace => {
  const { dot, seed, stacks } = proc;
  const { layer, factors, damage } = onLayers;
  return { t: at, status: dot.status, share, seed, stacks, factors, damage, layer };
};

type Where = { readonly built: BuiltAttack; readonly defence: Defence; readonly weight: number };

/** The tick where it finds the enemy one way: what it shows, what is left, and what it broke. */
const landedOn = (state: EnemyState, proc: Ticking, where: Where & { readonly fight: Fight }) => {
  const { built, defence, weight, fight } = where;
  const onLayers = tickOnLayers(proc.dot, proc.attacker, { built, target: fight.target, defence });
  const share = proc.share * weight;
  const outcome = [share, onLayers.applied.left] as const;
  const tick = traceOf(proc, { at: state.at, share, onLayers });
  return { tick, outcome, broken: brokenBy(defence.left, [outcome]) };
};

/**
 * One tick of a DoT proc, or a pulse, on the enemy as it is when the tick lands (BIBLE §8): with the
 * Viral, Magnetic and Corrosive stacks on it then, on the first layer it has left that the tick's type
 * damages, wearing its layers down as `tickOnLayers` says. In the shield gate's window, 5% of it
 * reaches health (T-49); in expected value, as likely as the window is open.
 */
export const landTick = (state: EnemyState, proc: Ticking, fight: Fight) => {
  const built = withTaken(proc.built, takenFrom(state, fight.library));
  const landed = branchesOf(state, fight.defence).map(({ defence, weight }) =>
    landedOn(state, proc, { built, defence, weight, fight }),
  );
  const broken = landed.reduce((sofar, each) => bothBroken(sofar, each.broken), NOTHING_BROKEN);
  const left = leftAfter(
    state.left,
    landed.map(({ outcome }) => outcome),
  );
  const received = landed.map(({ tick }) => [proc.dot.dealsAs, tick.damage * tick.share] as const);
  const adapted = adaptedAfter({ ...state, left }, received, fight.defence);
  const after = opened(adapted, broken.shield);
  const breaks = afterBreaks(after, broken, { built: proc.built, fight });
  return { state: breaks.state, ticks: [...landed.map(({ tick }) => tick), ...breaks.ticks] };
};
