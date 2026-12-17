import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { compose, elementMod, perType, physicalMod } from '@/testing/composition';

const SENSATE = elementMod('sensate-rounds', 'tau', 0.9);
const HEAVY_TRAUMA = physicalMod('heavy-trauma', 'impact', 1.5);
const MAIM = physicalMod('maim', 'slash', 1.2);
/** As the wiki lists it: Slash, then Puncture. */
const RENDING_STRIKE = mod('rending-strike', [
  add('damage.ips.slash', 0.9),
  add('damage.ips.puncture', 1.1),
]);

const typesOf = (hit: ReturnType<typeof compose>) => Object.keys(perType(hit, 'ratio'));

describe('Tau and a physical type a mod changes', () => {
  it('make one type of their sum: modded 20 Impact and 190 Tau are 210 Bind (the wiki)', () => {
    const doubled = physicalMod('impact-mod', 'impact', 1);
    const hit = compose({
      damage: { impact: 10, slash: 90 },
      modules: [doubled, elementMod('tau-mod', 'tau', 1.9)],
    });
    expect(perType(hit, 'ratio')).toEqual({ slash: 0.9, bind: 2.1 });
  });

  it('make Marrow of Puncture and Rend of Slash', () => {
    const punctured = compose({ modules: [physicalMod('piercing-hit', 'puncture', 1.5), SENSATE] });
    const slashed = compose({ modules: [MAIM, SENSATE] });
    expect(perType(punctured, 'ratio')).toEqual({ impact: 0.3, slash: 0.4, marrow: 1.65 });
    expect(perType(slashed, 'ratio')).toEqual({ impact: 0.3, puncture: 0.3, rend: 1.78 });
  });

  it('proc the combined status and neither of their own', () => {
    const { procStatuses } = compose({ modules: [HEAVY_TRAUMA, SENSATE] });
    expect([...procStatuses]).toEqual([
      ['puncture', 'weakened'],
      ['slash', 'bleed'],
      ['bind', 'bind'],
    ]);
  });

  it('keep both bonuses in the trace', () => {
    const bind = compose({ modules: [HEAVY_TRAUMA, SENSATE] }).types.get('bind');
    expect(bind?.effects.map(({ source }) => source.id)).toEqual([
      'heavy-trauma',
      'sensate-rounds',
    ]);
  });
});

describe('Tau pairs with', () => {
  it('nothing a mod leaves alone: the weapon’s own Impact stays apart', () => {
    expect(typesOf(compose({ modules: [SENSATE] }))).toEqual([
      'impact',
      'puncture',
      'slash',
      'tau',
    ]);
  });

  it('nothing with no Tau', () => {
    expect(typesOf(compose({ modules: [HEAVY_TRAUMA] }))).toEqual(['impact', 'puncture', 'slash']);
  });

  it('the first physical type a mod changes, in mod order', () => {
    expect(typesOf(compose({ modules: [MAIM, HEAVY_TRAUMA, SENSATE] }))).toContain('rend');
    expect(typesOf(compose({ modules: [HEAVY_TRAUMA, MAIM, SENSATE] }))).toContain('bind');
  });

  it('the type listed last of a mod’s two, as the wiki’s Rending Strike makes Marrow', () => {
    const hit = compose({ modules: [RENDING_STRIKE, SENSATE, HEAVY_TRAUMA] });
    expect(typesOf(hit)).toEqual(['impact', 'slash', 'marrow']);
  });

  it('the next modded type when the attack lacks the first', () => {
    const hit = compose({ damage: { slash: 100 }, modules: [HEAVY_TRAUMA, MAIM, SENSATE] });
    expect(perType(hit, 'ratio')).toEqual({ rend: 3.1 });
  });
});
