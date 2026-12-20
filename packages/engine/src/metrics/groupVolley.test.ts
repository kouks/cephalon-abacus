import { describe, expect, it } from 'vitest';

import { fightGroupOf, groupOf } from '@/testing/group';
import { attackOf } from '@/testing/metrics';

/** A shot that kills a grunt outright, with no crits or procs. */
const KILLER = attackOf('normal', { damage: { impact: 9999 }, critChance: 0, statusChance: 0 });

/** A missile at each of 2 enemies within 60 m once 2 kills fill its gauge, of this much damage. */
const missileOf = (impact: number, range = 60) =>
  attackOf('missile', {
    damage: { impact },
    critChance: 0,
    statusChance: 0,
    ammoCost: 0,
    volley: { kills: 2, targets: 2, range },
  });

describe.each(['expected', 'montecarlo'])('a volley that kills charge, in %s (ABA-645)', (mode) => {
  /** The missiles' hits in a fight of these many grunts, 10 m apart so none reaches another. */
  const missilesAt = (count: number, missile: object) => {
    const placed = Array.from({ length: count }, (_, n) => ({ id: 'grunt', x: 10 * n, y: 10 }));
    const group = groupOf([], { placed });
    const scenario = count === 1 ? { mode } : { mode, group };
    const { trace } = fightGroupOf({ attacks: [KILLER, missile], scenario });
    return trace.filter(({ extraOf }) => extraOf?.id === 'missile');
  };

  it('fires at 2 enemies each time 2 kills fill its gauge, but for the last kill', () => {
    // Kills 2 and 4 fire it, kill 6 ends the fight: 4 missiles, named as the volley.
    const hits = missilesAt(6, missileOf(1));
    expect(hits).toHaveLength(4);
    expect(new Set(hits.map(({ extraOf }) => extraOf?.name))).toEqual(new Set(['missile']));
  });

  it('isn’t charged by its own kills', () => {
    // Kill 2 fires it, its missiles kill 3 and 4, kill 5 fills half and kill 6 ends it.
    expect(missilesAt(6, missileOf(9999))).toHaveLength(2);
  });

  it('fires at none past its range, and never against one enemy', () => {
    expect(missilesAt(6, missileOf(1, 5))).toHaveLength(0);
    expect(missilesAt(1, missileOf(1))).toHaveLength(0);
  });
});
