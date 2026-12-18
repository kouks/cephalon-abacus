import { weapon } from '@abacus/data/testing/fixtures';
import { describe, expect, it } from 'vitest';

import type { StatStep } from '@/build/steps';
import { add, mod, SERRATION } from '@/testing/build';
import { compose, elementMod, physicalMod } from '@/testing/composition';

const read = (steps: readonly StatStep[] = []) =>
  steps.map(({ how, from, value }) => [
    how,
    Number(from.toPrecision(10)),
    Number(value.toPrecision(10)),
  ]);

const partsOf = (steps: readonly StatStep[] = []) =>
  steps.map(({ parts }) =>
    parts.map(({ value, type, origin, contribution, scaled }) => ({
      value: Number(value.toPrecision(10)),
      ...(type === undefined ? {} : { type }),
      ...(origin === undefined ? {} : { origin }),
      ...(contribution === undefined ? {} : { id: contribution.source.id }),
      ...(scaled === undefined ? {} : { scaled }),
    })),
  );

const [rifleAttack] = weapon.attacks;

/** The test rifle: 30 Impact, 30 Puncture and 40 Slash. */
describe("the modded base's steps (ABA-582)", () => {
  it("count an evolution's base bonus, then Condition Overload's share beside the others", () => {
    const evolution = mod('evolution', [add('base.damage', 100, { op: 'ADD' })]);
    const overload = mod('overload', [add('damage.conditionOverload', 0.8)]);
    const { moddedBase } = compose({
      modules: [evolution, SERRATION, overload],
      weaponChange: { attacks: [{ ...rifleAttack, gunCOMode: { partial: 0.5 } }] },
    });
    // Half of it, on 100 of the 200 base: a quarter.
    expect(read(moddedBase.steps)).toEqual([
      ['add', 100, 200],
      ['stack', 200, 570],
    ]);
    expect(partsOf(moddedBase.steps)[1]).toEqual([
      { value: 1.65, id: 'serration' },
      { value: 0.2, id: 'overload', scaled: { by: 0.25, why: 'overload' } },
    ]);
    expect(moddedBase.steps.at(-1)?.value).toBe(moddedBase.value);
  });

  it('times each multiplier of its own: Seismic Wave', () => {
    const seismic = mod('seismic-wave', [add('damage.multiplier.slam', 2)]);
    const { moddedBase } = compose({ modules: [SERRATION, seismic] });
    expect(read(moddedBase.steps)).toEqual([
      ['stack', 100, 265],
      ['each', 265, 795],
    ]);
  });

  it('never below zero', () => {
    const { moddedBase } = compose({ modules: [mod('riven', [add('damage.base', -1.5)])] });
    expect(read(moddedBase.steps)).toEqual([
      ['stack', 100, -50],
      ['atLeast', -50, 0],
    ]);
  });
});

describe("each type's steps end at its damage before quantizing", () => {
  const modules = [SERRATION, physicalMod('jagged-edge', 'slash', 1), elementMod('heat', 'heat')];

  it("a physical type: its own amount through the base's bonuses, then its own", () => {
    const slash = compose({ modules }).types.get('slash');
    expect(read(slash?.steps)).toEqual([
      ['stack', 40, 106],
      ['stack', 106, 212],
    ]);
  });

  it('an element: the modded base times each of its sources', () => {
    const heat = compose({ modules }).types.get('heat');
    expect(read(heat?.steps)).toEqual([['share', 265, 238.5]]);
    expect(partsOf(heat?.steps)).toEqual([[{ value: 0.9, type: 'heat', id: 'heat' }]]);
  });

  it('a combined element names both of its own', () => {
    const viral = compose({ modules: [elementMod('cold', 'cold'), elementMod('toxin', 'toxin')] });
    expect(partsOf(viral.types.get('viral')?.steps)).toEqual([
      [
        { value: 0.9, type: 'cold', id: 'cold' },
        { value: 0.9, type: 'toxin', id: 'toxin' },
      ],
    ]);
  });

  it('Tau and a modded physical type: the modded type and the Tau (the wiki’s 210 Bind)', () => {
    const hit = compose({
      damage: { impact: 10, slash: 90 },
      modules: [physicalMod('impact-mod', 'impact', 1), elementMod('tau-mod', 'tau', 1.9)],
    });
    const bind = hit.types.get('bind');
    expect(read(bind?.steps)).toEqual([['share', 100, 210]]);
    expect(partsOf(bind?.steps)).toEqual([
      [
        { value: 0.2, type: 'impact', origin: 'innate' },
        { value: 1.9, type: 'tau', id: 'tau-mod' },
      ],
    ]);
  });

  it('every type, on any of these builds', () => {
    for (const hit of [compose({ modules }), compose()]) {
      for (const { ratio, steps } of hit.types.values()) {
        expect(steps.at(-1)?.value ?? ratio * hit.moddedBase.value).toBeCloseTo(
          ratio * hit.moddedBase.value,
          9,
        );
      }
    }
  });
});

describe("the damage's steps", () => {
  it('the modded base, then every bonus a type adds: a physical one by its share', () => {
    const modules = [SERRATION, physicalMod('jagged-edge', 'slash', 1), elementMod('heat', 'heat')];
    const { damage } = compose({ modules });
    expect(read(damage.steps)).toEqual([
      ['stack', 100, 265],
      ['stack', 265, 609.5],
    ]);
    expect(partsOf(damage.steps)[1]).toEqual([
      { value: 0.9, type: 'heat', id: 'heat' },
      { value: 0.4, type: 'slash', id: 'jagged-edge', scaled: { by: 0.4, why: 'share' } },
    ]);
  });

  it('what is spread over the physical types once: Phoenix Talons', () => {
    const talons = mod('talons', [add('damage.ipsFromBase', 0.3)], { kind: 'buff' });
    const hit = compose({ modules: [talons] });
    expect(read(hit.damage.steps)).toEqual([['stack', 100, 130]]);
    expect(read(hit.types.get('impact')?.steps)).toEqual([['stack', 30, 39]]);
  });

  it('none past the base where nothing adds a type', () => {
    const { damage, moddedBase } = compose({ modules: [SERRATION] });
    expect(damage.steps).toEqual(moddedBase.steps);
  });
});
