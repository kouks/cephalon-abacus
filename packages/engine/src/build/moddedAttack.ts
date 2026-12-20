import type { Attack } from '@abacus/data/schema/attack';

import { readsAttack, withAttack } from './attackVariables';
import { composeDamage } from './composition/composeDamage';
import { convertsAt } from './converts';
import type { Moment } from './contributions';
import type { Loadout } from './loadout';
import { reloadCaster } from './reloadByCast';
import type { Selection } from './selectEffects';
import { stanceBonuses } from './stanceHit';
import { attackStats } from './stats/attackStats';
import { contributionsTo, sumBuckets } from './totalBuckets';

type At = { readonly selection: Selection; readonly moment: Moment };

/** The stance the build swings, as the source of its hits' bonuses. */
const stanceOf = ({ build, library }: Loadout) => {
  const id = build.stance?.id ?? '';
  return { id, name: library.stances.get(id)?.name ?? id };
};

/** The build's buckets, and the attack's stats and damage, at a moment. */
const modOnce = (loadout: Loadout, attack: Attack, { selection, moment }: At) => {
  const { build, library, weapon, collected, stance, assumptions } = loadout;
  const contributions = [
    ...contributionsTo(collected, library, { selection, moment }),
    ...stanceBonuses(stance, stanceOf(loadout)),
  ];
  const totals = sumBuckets(contributions, library);
  const forProcs = { selection: { ...selection, scope: 'proc' as const }, moment };
  const procTotals = sumBuckets(contributionsTo(collected, library, forProcs), library);
  const holster = build.holsterReload === true;
  const cast = reloadCaster(loadout) !== undefined;
  const stats = attackStats(weapon, attack, { totals, procTotals, assumptions, holster, cast });
  const converts = convertsAt(collected.converts, 'modded', {
    tags: selection.attackTags,
    stacks: moment.stacks,
  });
  const context = { build, library, contributions, totals, assumptions, converts };
  return { moment, totals, procTotals, stats, composition: composeDamage(weapon, attack, context) };
};

/**
 * The attack modded once, or twice where an effect scales with what it comes to: the second time
 * with the first's radius, magazine and status chances (BIBLE §13). The effects that read them
 * change none of them.
 */
export const moddedAttack = (loadout: Loadout, attack: Attack, at: At) => {
  const first = modOnce(loadout, attack, at);
  if (!readsAttack(loadout.collected)) return first;
  const moment = withAttack(at.moment, { weapon: loadout.weapon, attack, ...first });
  return modOnce(loadout, attack, { ...at, moment });
};
