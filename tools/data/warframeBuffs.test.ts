import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly modules?: readonly object[];
  readonly abilityStrength?: number;
  readonly head?: boolean;
  readonly conditionals?: object;
};

/** A rank 30 Braton at a level 1 Lancer, on the body or the head. */
const metricsOf = ({ modules = [], abilityStrength, head = false, conditionals }: Setup) => {
  const parsed = scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId: 'braton',
      modules,
      ...(abilityStrength === undefined ? {} : { abilityStrength }),
      ...(conditionals === undefined ? {} : { conditionals }),
    },
    enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
    aim: head ? { head: 1, body: 0 } : { head: 0, body: 1 },
  });
  return buildMetrics(parsed, library);
};

const hitOf = (setup: Setup) =>
  must(metricsOf(setup).byAttack[0]?.shots[0]?.shot.hits[0], 'A hit').hit;

const plain = metricsOf({});
const ratio = (setup: Setup) => metricsOf(setup).perShot / plain.perShot;
const factorOf = (setup: Setup, name: string) =>
  hitOf(setup).trace.factors.find((factor) => factor.name === name)?.value;
/** A white Bleed: its seed, and its tick's faction factor. */
const bleedOf = (setup: Setup) => {
  const bleed = hitOf(setup).trace.dots.find(({ status, tier }) => status === 'bleed' && !tier);
  const faction = bleed?.factors.find(({ name }) => name === 'faction')?.value;
  return { seed: bleed?.seed ?? 0, faction };
};

const id = (moduleId: string, more: object = {}) => [{ moduleId, ...more }];

describe('Warframe buffs on a Braton (BIBLE §13, ABA-124)', () => {
  it('Roar: +50% as a faction bonus, scaled by strength, and twice on its DoTs', () => {
    expect(ratio({ modules: id('roar') })).toBeCloseTo(1.5, 9);
    expect(ratio({ modules: id('roar'), abilityStrength: 1.3 })).toBeCloseTo(1.65, 9);
    const roared = bleedOf({ modules: id('roar') });
    expect(roared.seed / bleedOf({}).seed).toBeCloseTo(1.5, 9);
    expect(roared.faction).toBeCloseTo(1.5, 12);
  });

  it('Roar from a squadmate at 200%, and Damage Blessing beside it: 1 + 1 + 0.25', () => {
    const modules = [...id('roar', { abilityStrength: 2 }), ...id('damage-blessing')];
    expect(ratio({ modules })).toBeCloseTo(2.25, 9);
  });

  it('Eclipse: × 3 at 100%, × (1 + 2 × 1.3) at 130%, a final factor of its own', () => {
    expect(factorOf({ modules: id('eclipse') }, 'final.eclipse')).toBeCloseTo(3, 12);
    expect(ratio({ modules: id('eclipse'), abilityStrength: 1.3 })).toBeCloseTo(3.6, 9);
  });

  it('Vex Armor: Fury adds to Serration in the base, 1 + 1.65 + 2.75', () => {
    const both = ratio({ modules: [...id('serration'), ...id('vex-armor')] });
    expect(both).toBeCloseTo(5.4, 9);
  });

  it('Covenant: +50% crit chance after mods on the body, +200% on a weak point', () => {
    const chanceOf = (setup: Setup) => hitOf(setup).crit.chance.value;
    const braton = chanceOf({});
    expect(chanceOf({ modules: id('covenant') })).toBeCloseTo(braton + 0.5, 12);
    expect(chanceOf({ modules: id('covenant'), head: true })).toBeCloseTo(braton + 2, 12);
  });

  it('Electric Shield: crit multiplier × 2 once, and +50% Electricity a shield that its ticks don’t take', () => {
    const shields = (stacks: number) => ({
      modules: [...id('electric-shield'), ...id('electric-shield-crit')],
      conditionals: {
        all: 'off',
        overrides: [
          { sourceId: 'electric-shield', trigger: 'whileThroughShields', state: { stacks } },
        ],
      },
    });
    const { crit, trace } = hitOf(shields(1));
    expect(crit.multiplier.value).toBeCloseTo(2 * hitOf({}).crit.multiplier.value, 12);
    const electricity = must(trace.perType.get('electricity'), 'Electricity');
    expect(electricity).toBeGreaterThan(0);
    const six = hitOf(shields(6));
    expect(six.trace.perType.get('electricity')).toBeCloseTo(6 * electricity, 9);
    expect(six.crit.multiplier.value).toBeCloseTo(crit.multiplier.value, 12);
    const shock = trace.dots.find(({ status }) => status === 'tesla-chain');
    expect(shock?.factors.find(({ name }) => name === 'element')?.value).toBe(1);
  });
});
