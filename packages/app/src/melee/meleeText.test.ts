import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { meleeContextOf as contextOf } from '@/testing/melee';
import { scenarioOf } from '@/testing/scenario';

import { combosOf, combosDiffer, modeLabel, namedStancesOf } from './meleeSetup';
import { buttonLines } from './meleeText';
import { startingStance, withAttack, withCombo, withStance } from './meleeWrites';

const gram = contextOf('gram-prime');
const orthos = contextOf('orthos-prime');
const buildOf = (weaponId: string, build: Partial<Scenario['build']> = {}) =>
  scenarioOf({ weaponId, ...build }).build;

describe('the column’s button (ABA-383)', () => {
  it('names a stance’s picked combo, the stance and the heavy rule', () => {
    const build = buildOf('gram-prime', {
      stance: { id: 'cleaving-whirlwind', combo: 'forward' },
      heavyAt: 12,
    });
    expect(buttonLines(build, gram)).toEqual({
      title: 'Forward combo',
      detail: 'Cleaving Whirlwind · Heavy at 12x',
    });
  });

  it('names a heavy attack on Tennokai, with a Tennokai mod alone (ABA-428)', () => {
    const build = buildOf('gram-prime', { heavyAt: 12, heavyOnOpportunity: true });
    expect(buttonLines(build, { ...gram, hasTennokai: true }).detail).toBe(
      'No stance · Heavy at 12x · Heavy on Tennokai',
    );
    expect(buttonLines(build, gram).detail).toBe('No stance · Heavy at 12x');
  });

  it('names a heavy attack only to turn the Incarnon form on (ABA-386)', () => {
    const build = buildOf('innodem', { heavyAt: 'form' });
    expect(buttonLines(build, contextOf('innodem')).detail).toBe(
      'No stance · Heavy to activate Incarnon',
    );
  });

  it('names a heavy attack on Tennokai only to turn the Incarnon form on (ABA-604)', () => {
    const build = buildOf('innodem', { heavyOnOpportunity: 'form' });
    expect(buttonLines(build, { ...contextOf('innodem'), hasTennokai: true }).detail).toBe(
      'No stance · Heavy on Tennokai to activate Incarnon',
    );
  });

  it('names the heavy attack from the combo it starts at, even 1x, and no stance', () => {
    const build = buildOf('gram-prime', {
      attackId: 'heavy',
      stance: { id: 'cleaving-whirlwind' },
    });
    expect(buttonLines(build, gram)).toEqual({ title: 'Heavy attack', detail: 'From a 1x combo' });
    expect(buttonLines({ ...build, combo: 220 }, gram).detail).toBe('From a 12x combo');
  });

  it('names the normal attack with no stance where the class’s combos are all one', () => {
    const build = buildOf('gram-prime', {
      stance: must(startingStance(gram), 'Gram starts stanceless'),
    });
    expect(buttonLines(build, gram)).toEqual({ title: 'Normal attack', detail: 'No stance' });
  });

  it('names a combo of the class’s own where they differ, and a heavy slam by its name', () => {
    const build = buildOf('orthos-prime', { stance: { id: 'stanceless-polearm', combo: 'block' } });
    expect(buttonLines(build, orthos).title).toBe('Block combo');
    expect(buttonLines({ ...build, attackId: 'heavy-slam' }, orthos).title).toBe('Heavy slam');
  });
});

describe('the dialog’s words', () => {
  it('names each mode without " Attack", in sentence case', () => {
    expect(contextOf('glaive-prime').modes.map(modeLabel)).toEqual([
      'Normal',
      'Slide',
      'Throw',
      'Charged throw',
      'Slam',
      'Heavy slam',
    ]);
  });

  it('offers no choice of combos where every input swings the same one', () => {
    expect(combosDiffer(combosOf(buildOf('gram-prime'), gram))).toBe(false);
    expect(combosDiffer(combosOf(buildOf('orthos-prime'), orthos))).toBe(true);
  });
});

describe('what the dialog writes', () => {
  const start = buildOf('gram-prime', {
    stance: must(startingStance(gram), 'Gram starts stanceless'),
  });

  it('starts a melee build on the class’s own combos, swinging the first', () => {
    expect(start.stance).toEqual({ id: 'stanceless-heavy-blade', combo: 'neutral' });
  });

  it('puts a stance in the slot, keeping the combo swung where it has it', () => {
    const forward = withCombo(start, 'forward');
    expect(withStance(forward, 'cleaving-whirlwind', gram).stance).toEqual({
      id: 'cleaving-whirlwind',
      combo: 'forward',
    });
    expect(withStance(forward, undefined, gram).stance?.id).toBe('stanceless-heavy-blade');
  });

  it('keeps the stance in its slot for a heavy attack, with no combo and no heavy rule', () => {
    const named = { ...withStance(start, 'cleaving-whirlwind', gram), heavyAt: 6 };
    const heavy = withAttack(named, 'heavy', gram);
    expect(heavy).toMatchObject({ attackId: 'heavy', stance: { id: 'cleaving-whirlwind' } });
    expect(heavy.stance).not.toHaveProperty('combo');
    expect(heavy).not.toHaveProperty('heavyAt');
    expect(withAttack(named, 'slide', gram).heavyAt).toBe(6);
    expect(withAttack(heavy, 'normal', gram).stance).toEqual({
      id: 'cleaving-whirlwind',
      combo: 'neutral',
    });
  });
});

describe('a weapon’s own combo (ABA-448)', () => {
  const verdilac = contextOf('verdilac');

  it('takes its stance’s place for its input, and is no stance to pick', () => {
    const build = buildOf('verdilac', { stance: { id: 'burning-wasp', combo: 'block' } });
    const names = combosOf(build, verdilac).map(({ input, name }) => `${input}: ${name ?? ''}`);
    expect(names).toContain('block: Verdilac Block (unofficial)');
    expect(namedStancesOf(verdilac).map(({ id }) => id)).toEqual(['burning-wasp', 'coiling-viper']);
    expect(verdilac.modes.map(({ attackId }) => attackId)).not.toContain('energy-wave');
  });
});
