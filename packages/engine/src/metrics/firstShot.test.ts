import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** Charged Chamber: +40% on a magazine's first shot, a multiplier of its own (its page). */
const CHAMBER = mod('charged-chamber', [
  add('damage.multiplier.firstShot', 0.4, {
    condition: { trigger: 'whileFirstInMagazine', target: 'self' },
  }),
]);

/** Each shot's damage, in order: the test rifle never crits. */
const shotsOf = ({ trace }: { readonly trace: readonly HitTrace[] }) => {
  const byTime = new Map<number, number>();
  for (const { t, perType, share = 1 } of trace) {
    const dealt = [...perType.values()].reduce((sum, value) => sum + value, 0);
    byTime.set(t, (byTime.get(t) ?? 0) + dealt * share);
  }
  return [...byTime.values()];
};

/** Two shots a second from a magazine of 3, with the scenario's switches all on or all off. */
const fightOf = (modules: readonly { readonly id: string }[], all: 'on' | 'off') =>
  simulateBuild({
    modules,
    attacks: [attackOf('normal', { fireRate: 2, statusChance: 0 })],
    weaponChange: { ammo: { magazine: 3, maxAmmo: 540, reloadStyle: 'magazine', reloadTime: 1 } },
    build: { conditionals: { all, overrides: [] } },
    scenario: { duration: 6 },
  });

/** What the modules multiply each shot by, against the same fight without them, to 9 places. */
const gainsOf = (all: 'on' | 'off') => {
  const plain = shotsOf(fightOf([], all));
  return shotsOf(fightOf([CHAMBER], all)).map(
    (dealt, shot) => Math.round((dealt / (plain[shot] ?? 0)) * 1e9) / 1e9,
  );
};

describe('Charged Chamber in a fight (its page, ABA-504)', () => {
  it.each(['on', 'off'] as const)(
    'gives each magazine’s first shot x1.4 and no other, the switches all %s',
    (all) => {
      const gains = gainsOf(all);
      expect(gains.length).toBeGreaterThan(6);
      expect(gains).toEqual(gains.map((_, shot) => (shot % 3 === 0 ? 1.4 : 1)));
    },
  );
});
