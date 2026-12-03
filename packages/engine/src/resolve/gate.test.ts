import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { tickOnLayers } from '@/resolve/dot/tickOnLayers';
import { dealt, factorOf, hit, LAYER_RULES, makeTarget, WEAK_POINT } from '@/testing/hit';
import { procOf } from '@/testing/tick';

import type { Defence } from './defence';

/** Shields that broke under 0.1 s ago, and 10,000 health without armor. */
const WINDOW: Defence = {
  layer: 'health',
  armor: 0,
  rules: LAYER_RULES,
  left: { overguard: 0, shield: 0, health: 10_000 },
  gated: true,
};

const SHUT: Defence = { ...WINDOW, gated: false };

const white = { critChance: 0 };

describe('a hit in the shield gate’s window (BIBLE §10, T-49)', () => {
  it('deals 5% of what it would on health, and the gate factor names it per type', () => {
    const gated = hit({ attack: white, defence: WINDOW });
    const open = hit({ attack: white, defence: SHUT });
    expect(gated.total).toBeCloseTo(open.total * 0.05, 9);
    expect(gated.tiers[0]?.total).toBeCloseTo(open.total * 0.05, 9);
    expect(factorOf(gated, 'gate', 'impact').value).toBe(0.05);
    expect(factorOf(open, 'gate', 'impact').value).toBe(1);
  });

  it('deals all of it on a weak point, which goes past the gate (T-7)', () => {
    const gated = hit({ attack: white, defence: WINDOW }, WEAK_POINT);
    expect(gated.total).toBeCloseTo(hit({ attack: white, defence: SHUT }, WEAK_POINT).total, 9);
  });

  it('lets Toxin, which skips shields, through in full', () => {
    const attack = { ...white, damage: { toxin: 100 } };
    expect(factorOf(hit({ attack, defence: WINDOW }), 'gate', 'toxin').value).toBe(1);
  });

  it('shows on the shields what they took, less 5%, and 5% of it on health', () => {
    const full = hit({ attack: white, defence: SHUT }).total;
    const [tier] = dealt({ attack: white, defence: WINDOW });
    expect(tier?.dealt).toEqual([
      { layer: 'shield', shown: Math.round(full) - Math.round(full * 0.05), applied: 0 },
      { layer: 'health', shown: Math.round(full * 0.05), applied: full * 0.05 },
    ]);
  });
});

describe('a tick in the shield gate’s window (T-49)', () => {
  const tickOn = (defence: Defence, assumptions = {}) => {
    const { dot, built, attacker } = procOf({ assumptions });
    return tickOnLayers(dot, attacker, { built, target: makeTarget(), defence });
  };

  it('deals 5% of itself on health, and shows the rest on the shields', () => {
    const open = tickOn(SHUT);
    const gated = tickOn(WINDOW);
    expect(gated.damage).toBeCloseTo(open.damage * 0.05, 9);
    expect(must(gated.factors.at(-1), 'A gate').value).toBe(0.05);
    expect(gated.applied.dealt.map(({ layer, shown }) => [layer, shown])).toEqual([
      ['shield', Math.round(open.damage) - Math.round(open.damage * 0.05)],
      ['health', Math.round(open.damage * 0.05)],
    ]);
  });

  it('goes past the gate in full without tickBreakGated, as on a weak point', () => {
    const gated = tickOn(WINDOW, { tickBreakGated: false });
    expect(gated.damage).toBeCloseTo(tickOn(SHUT).damage, 9);
    expect(gated.applied.dealt.map(({ layer }) => layer)).toEqual(['health']);
  });
});
