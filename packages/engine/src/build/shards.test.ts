import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, makeLibrary, makeScenario, mod } from '@/testing/build';
import { procOf } from '@/testing/tick';

import { collectEffects } from './collectEffects';

const shard = (id: string, colour: string, effects: readonly object[] = []) =>
  mod(id, effects, { kind: 'shard', shard: { colour } });

/** A Tauforged Violet's +45% Electricity, and +15% for each Crimson, Azure or Violet shard (its page). */
const VIOLET = shard('violet', 'violet', [
  add('damage.element.electricity', 0.45),
  ...['crimson', 'azure', 'violet'].map((colour) =>
    add('damage.element.electricity', { value: 0.15, times: [`shardsOf:${colour}`] }),
  ),
]);
const CRIMSON = shard('crimson', 'crimson');
const AMBER = shard('amber', 'amber');

/** The build's Electricity from these shards, by id, and its warnings. */
const electricityOf = (ids: readonly string[]) => {
  const library = makeLibrary([VIOLET, CRIMSON, AMBER]);
  const { effects, warnings } = collectEffects(
    makeScenario(ids.map((moduleId) => ({ moduleId }))),
    library,
  );
  const total = effects
    .filter(({ bucket }) => bucket === 'damage.element.electricity')
    .reduce((sum, { value }) => sum + value, 0);
  return { total, warnings, effects };
};

describe('Archon Shards (ABA-230)', () => {
  it('count each time they are in the build, as five of one shard do in the game', () => {
    const { total, warnings } = electricityOf(['violet', 'violet', 'violet', 'violet', 'violet']);
    expect(warnings).toEqual([]);
    expect(total).toBeCloseTo(6, 12);
  });

  it.each([
    ['1 electricity shard on its own gives 60%', ['violet'], 0.6],
    ['2 electricity shards give a total of 150%', ['violet', 'violet'], 1.5],
    [
      '2 electricity shards and 3 crimson shards would give 240%',
      ['violet', 'violet', 'crimson', 'crimson', 'crimson'],
      2.4,
    ],
    ['an Amber shard counts for nothing', ['violet', 'amber'], 0.6],
  ])('Violet’s Electricity: %s', (_, ids, expected) => {
    expect(electricityOf(ids).total).toBeCloseTo(expected, 12);
  });

  it('leave no shard count for a fight to read', () => {
    const { effects } = electricityOf(['violet', 'crimson']);
    expect(effects.every(({ times }) => times.length === 0)).toBe(true);
  });

  it('still count a mod twice once', () => {
    const { warnings } = collectEffects(
      makeScenario([{ moduleId: 'twice' }, { moduleId: 'twice' }]),
      makeLibrary([mod('twice', [add('damage.base', 1)])]),
    );
    expect(warnings).toEqual([{ code: 'duplicateModule', moduleId: 'twice' }]);
  });
});

describe('status damage of one status (an Emerald shard’s Toxin, ABA-230)', () => {
  const EMERALD = shard('emerald', 'emerald', [add('status.damageOf.poison', 0.3)]);
  const ELEMENTALIST = mod('elementalist', [add('status.damage', 0.9)]);
  const statusDamageOf = (status: string, modules: readonly { readonly id: string }[]) => {
    const { attacker } = procOf({ status, attack: { damage: { toxin: 100 } }, modules });
    return must(
      attacker.find(({ name }) => name === 'statusDamage'),
      'Status damage',
    ).value;
  };

  it('raises Toxin’s ticks, added to the Elementalists’', () => {
    expect(statusDamageOf('poison', [EMERALD])).toBeCloseTo(1.3, 12);
    expect(statusDamageOf('poison', [EMERALD, ELEMENTALIST])).toBeCloseTo(2.2, 12);
  });

  it('leaves every other status’s alone', () => {
    expect(statusDamageOf('bleed', [EMERALD, ELEMENTALIST])).toBeCloseTo(1.9, 12);
  });
});
