import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Assumptions } from '@/assumptions';
import { buildAttack } from '@/build/buildAttack';
import type { LayersLeft } from '@/resolve/applyHit';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';
import type { AimedPart } from '@/resolve/target';
import { add, makeLibrary, mod } from '@/testing/build';
import { BODY, HEAD, loadoutOf, makeTarget } from '@/testing/hit';

import { stateOf } from './enemyState';
import type { Fight } from './pellet';
import type { Strike } from './strikes';
import { stacksAt } from './statuses';
import { pullTrigger } from './trigger';

const library = makeLibrary([]);
const ON_BODY: readonly AimedPart[] = [{ part: BODY, share: 1 }];
const TAU = { damage: { tau: 100 }, statusChance: 1, critChance: 0 };
const VULNERABILITY = 'status-vulnerability';

type Pull = {
  readonly left?: Partial<LayersLeft>;
  readonly fight?: Partial<Fight>;
  readonly parts?: readonly AimedPart[];
  readonly modules?: readonly { readonly id: string }[];
  readonly at?: number;
  /** How much of a shot the pull is. */
  readonly weight?: number;
  readonly assumptions?: Partial<Assumptions>;
  /** The combo multiplier a melee hit is at. */
  readonly combo?: number;
};

const strikeOf = (attack: object, setup: Pull = {}): Strike => {
  const { parts = ON_BODY, modules = [], assumptions = {} } = setup;
  const loadout = loadoutOf({ attack, modules, assumptions });
  const built = {
    ...buildAttack(loadout, must(loadout.weapon.attacks[0], 'An attack')),
    ...(setup.combo === undefined ? {} : { combo: setup.combo }),
  };
  return { built, parts: parts.map((aimed) => ({ ...aimed, built })), distance: 10 };
};

const fightWith = ({ left = {}, fight = {} }: Pull): Fight => ({
  target: makeTarget(),
  most: { overguard: 0, shield: 0, health: 1000, ...left },
  defence: {
    layer: 'health',
    armor: 0,
    rules: library.damageTypes,
    left: { overguard: 0, shield: 0, health: 1000, ...left },
  },
  library,
  enemy: {},
  roller: EXPECTED_ROLLER,
  ...fight,
});

const pull = (attacks: readonly object[], setup: Pull = {}) => {
  const fight = fightWith(setup);
  const strikes = attacks.map((attack) => strikeOf(attack, setup));
  const shot = { strikes, weight: setup.weight ?? 1 };
  return pullTrigger(stateOf(fight.defence.left, setup.at), shot, fight);
};

const amplifierOf = (factors: readonly { readonly name: string; readonly value: number }[]) =>
  factors.find(({ name }) => name === 'amplifier')?.value;

const layersOf = (dealt: readonly { readonly layer: string }[]) => dealt.map(({ layer }) => layer);

describe('the pellets of one trigger pull', () => {
  it('wear the layers down one at a time, and meet the shield gate once shields break', () => {
    const attack = { damage: { impact: 100 }, critChance: 0, statusChance: 0, multishot: 3 };
    const { state, hits } = pull([attack], { left: { shield: 150 } });
    const layers = hits.map(({ dealt }) => layersOf(dealt[0]?.dealt ?? []));
    expect(layers).toEqual([['shield'], ['shield', 'health'], ['shield', 'health']]);
    expect(hits.map(({ hit }) => hit.trace.layer)).toEqual(['shield', 'shield', 'health']);
    expect(hits[2]?.hit.total).toBeCloseTo(5, 9);
    expect(state.left.shield).toBe(0);
    expect(state.left.health).toBeCloseTo(1000 - 2.5 - 5, 9);
  });

  it('open the shield gate’s window for 0.1 s, after which hits meet health in full', () => {
    const attack = { damage: { impact: 100 }, critChance: 0, statusChance: 0, multishot: 3 };
    const { state } = pull([attack], { left: { shield: 150 }, at: 2 });
    expect(state.gate).toEqual({ until: 2.1, share: 1 });
    const fight = fightWith({ left: { shield: 150 } });
    const shot = { strikes: [strikeOf(attack)], weight: 1 };
    const later = pullTrigger({ ...state, at: 2.1 }, shot, fight);
    const layers = later.hits.map(({ dealt }) => layersOf(dealt[0]?.dealt ?? []));
    expect(layers).toEqual([['health'], ['health'], ['health']]);
    expect(later.state.left.health).toBeCloseTo(state.left.health - 300, 9);
  });

  it('in expected value, meet the window as likely as it is open, and the rest as they are', () => {
    const attack = { damage: { impact: 100 }, critChance: 0.5, statusChance: 0, multishot: 2 };
    const { state, hits } = pull([attack], { left: { shield: 150 } });
    const second = hits.filter(({ pellet }) => pellet === 1);
    expect(second.map(({ amount, hit }) => [amount, hit.trace.layer])).toEqual([
      [0.5, 'health'],
      [0.5, 'shield'],
    ]);
    const [white, yellow] = must(hits[0], 'A pellet').dealt.map(({ dealt }) => dealt);
    const yellowRest = must(yellow?.[1], 'The yellow breaks the shields').applied;
    expect(white?.map(({ layer }) => layer)).toEqual(['shield']);
    const gated = 0.5 * 0.05 * (100 + yellowRest / 0.05 + 150) * 0.5;
    const shut = 0.5 * 0.5 * (2.5 + yellowRest + (150 - 50) * 0.05);
    expect(state.gate?.share).toBeCloseTo(1, 9);
    expect(state.left.health).toBeCloseTo(1000 - 0.5 * yellowRest - gated - shut, 9);
  });

  it('leave the neutral dummy’s endless health endless, though all of each lands', () => {
    const attack = { damage: { impact: 100 }, critChance: 0, statusChance: 0 };
    const { state } = pull([attack], { left: { health: Number.POSITIVE_INFINITY } });
    expect(state.left.health).toBe(Infinity);
  });

  it('see what earlier pellets left on the enemy: Tau makes the next chance 10% more', () => {
    const { state, hits } = pull([{ ...TAU, multishot: 2 }]);
    expect(hits.map(({ hit }) => hit.trace.procs[0]?.count)).toEqual([1, expect.closeTo(1.1, 12)]);
    expect(stacksAt(state.statuses, VULNERABILITY, 0)).toBeCloseTo(2.1, 12);
  });

  it('are a direct hit and then its explosion, which sees the direct hit’s statuses', () => {
    const { state } = pull([TAU, TAU]);
    expect(stacksAt(state.statuses, VULNERABILITY, 0)).toBeCloseTo(2.1, 12);
  });

  it('end in a share of a pellet, in expected value', () => {
    const { state, hits } = pull([{ ...TAU, multishot: 1.5 }]);
    expect(hits.map(({ pellet, amount }) => [pellet, amount])).toEqual([
      [0, 1],
      [1, 0.5],
    ]);
    expect(state.left.health).toBeCloseTo(1000 - 150, 9);
    expect(stacksAt(state.statuses, VULNERABILITY, 0)).toBeCloseTo(1 + 0.5 * 1.1, 12);
  });

  it('are as much of a pellet as the shot is of a shot: the share that ends a magazine', () => {
    const { state, hits } = pull([{ ...TAU, multishot: 1.5 }], { weight: 0.5 });
    expect(hits.map(({ amount }) => amount)).toEqual([0.5, 0.25]);
    expect(state.left.health).toBeCloseTo(1000 - 75, 9);
  });

  it('are whole when drawn, and so are their stacks', () => {
    const fight = { roller: drawingRoller(() => 0.25) };
    const { state, hits } = pull([{ ...TAU, multishot: 1.5 }], { fight });
    expect(hits.map(({ amount }) => amount)).toEqual([1, 1]);
    expect(state.left.health).toBe(800);
    expect(stacksAt(state.statuses, VULNERABILITY, 0)).toBe(2);
  });

  it('mix the parts aimed at, in expected value', () => {
    const parts = [
      { part: HEAD, share: 0.5 },
      { part: BODY, share: 0.5 },
    ];
    const attack = { damage: { impact: 100 }, critChance: 0, statusChance: 0 };
    const { state, hits } = pull([attack], { parts });
    expect(hits.map(({ amount }) => amount)).toEqual([0.5, 0.5]);
    expect(state.left.health).toBeCloseTo(1000 - (0.5 * 300 + 0.5 * 100), 9);
  });

  it('carry the time and their number in their traces', () => {
    const { hits } = pull([{ ...TAU, multishot: 2 }], { at: 5 });
    expect(hits.map(({ hit }) => [hit.trace.t, hit.trace.pellet])).toEqual([
      [5, 0],
      [5, 1],
    ]);
  });
});

describe('the statuses they leave', () => {
  const COLD = { damage: { cold: 100 }, statusChance: 6, critChance: 0 };
  const VIRAL_THREE = { damage: { impact: 100 }, critChance: 0, statusChance: 0, multishot: 3 };

  it('take at most 4 Cold stacks while the enemy has Overguard (the wiki’s Cold page)', () => {
    const guarded = pull([COLD], { left: { overguard: 100_000 } });
    expect(stacksAt(guarded.state.statuses, 'freeze', 0)).toBe(4);
    expect(stacksAt(pull([COLD]).state.statuses, 'freeze', 0)).toBe(6);
  });

  it('last as long as status duration makes them', () => {
    const lasting = mod('lasting', [add('status.duration', 1)]);
    const { state } = pull([TAU], { modules: [lasting] });
    expect(stacksAt(state.statuses, VULNERABILITY, 15.9)).toBe(1);
    expect(stacksAt(pull([TAU]).state.statuses, VULNERABILITY, 8)).toBe(0);
  });

  it('amplify the pellets after them: the second hits health twice as hard after a Viral proc', () => {
    const viral = { damage: { impact: 100 }, critChance: 0, statusChance: 0, multishot: 2 };
    const attack = { ...viral, forcedProcs: [{ status: 'virus', count: 1 }] };
    const { hits } = pull([attack]);
    expect(hits.map(({ hit }) => hit.total)).toEqual([100, expect.closeTo(200, 9)]);
    expect(hits.map(({ hit }) => amplifierOf(hit.trace.factors))).toEqual([1, 2]);
  });

  it('amplify every pellet of the same pull, one Viral stack more each (T-50)', () => {
    const attack = { ...VIRAL_THREE, forcedProcs: [{ status: 'virus', count: 1 }] };
    const { hits, state } = pull([attack]);
    expect(hits.map(({ hit }) => amplifierOf(hit.trace.factors))).toEqual([1, 2, 2.25]);
    expect(stacksAt(state.statuses, 'virus', 0)).toBe(3);
  });

  it('amplify only the next pull if pelletsSeeEarlierProcs is off, explosions too', () => {
    const attack = { ...VIRAL_THREE, forcedProcs: [{ status: 'virus', count: 1 }] };
    const { hits, state } = pull([attack, attack], {
      assumptions: { pelletsSeeEarlierProcs: false },
    });
    expect(hits.map(({ hit }) => amplifierOf(hit.trace.factors))).toEqual([1, 1, 1, 1, 1, 1]);
    expect(stacksAt(state.statuses, 'virus', 0)).toBe(6);
  });

  it('amplify on the layer each pellet meets: Magnetic on shields', () => {
    const magnetic = { damage: { impact: 100 }, critChance: 0, statusChance: 0, multishot: 2 };
    const attack = { ...magnetic, forcedProcs: [{ status: 'disrupt', count: 1 }] };
    const { state } = pull([attack], { left: { shield: 1000 } });
    expect(state.left.shield).toBeCloseTo(1000 - 100 - 200, 9);
  });

  it('lift for 1 s more each combo tier, which status duration leaves alone (the wiki’s Lifted page)', () => {
    const attack = { ...TAU, statusChance: 0, forcedProcs: [{ status: 'lifted', count: 1 }] };
    const lasting = mod('lasting', [add('status.duration', 1)]);
    const lifted = (combo: number) => pull([attack], { combo, modules: [lasting] }).state.statuses;
    expect([2.9, 3].map((at) => stacksAt(lifted(3), 'lifted', at))).toEqual([1, 0]);
    expect([0.9, 1].map((at) => stacksAt(lifted(1), 'lifted', at))).toEqual([1, 0]);
  });

  it('can last until the enemy dies: Microwave', () => {
    const attack = { ...TAU, statusChance: 0, forcedProcs: [{ status: 'microwave', count: 1 }] };
    expect(stacksAt(pull([attack]).state.statuses, 'microwave', 1e9)).toBe(1);
  });
});
