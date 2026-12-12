import { describe, expect, it } from 'vitest';

import { library } from '@/testing/library';

import { DAMAGE_ICONS, damagePartsOf } from './damageIcons';

describe('damagePartsOf', () => {
  it('cuts a line where it names a damage type, each part with its type', () => {
    expect(damagePartsOf('+90% Heat and +60% Toxin')).toEqual([
      { text: '+90% ' },
      { text: 'Heat', type: 'heat' },
      { text: ' and +60% ' },
      { text: 'Toxin', type: 'toxin' },
    ]);
  });

  it('marks a status by its own name with its damage type', () => {
    expect(damagePartsOf('Virus 4 · Tesla Chain 2')).toEqual([
      { text: 'Virus', type: 'viral' },
      { text: ' 4 · ' },
      { text: 'Tesla Chain', type: 'electricity' },
      { text: ' 2' },
    ]);
  });

  it('leaves whole words alone that only start with a name, and a Blast Radius', () => {
    expect(damagePartsOf('Heated Charge')).toEqual([{ text: 'Heated Charge' }]);
    expect(damagePartsOf('+24% Blast Radius')).toEqual([{ text: '+24% Blast Radius' }]);
    expect(damagePartsOf('Blast falloff')).toEqual([{ text: 'Blast falloff' }]);
  });

  it.each(['Magnetic Strafe +60%', 'Molten Impact', 'Corrosive Projection', 'Void Angel'])(
    'leaves %s alone: a name, not a damage type',
    (line) => {
      expect(damagePartsOf(line)).toEqual([{ text: line }]);
    },
  );

  it('still marks a type after a separator or a lower-case word', () => {
    expect(damagePartsOf('Soma Prime · Viral crit, weak to Impact')).toEqual([
      { text: 'Soma Prime · ' },
      { text: 'Viral', type: 'viral' },
      { text: ' crit, weak to ' },
      { text: 'Impact', type: 'impact' },
    ]);
  });
});

describe('every damage type and status in the library', () => {
  const types = [...library.damageTypes.values()].filter(
    ({ proc, id }) => proc !== undefined || id === 'true',
  );

  it.each(types.map(({ id, name }) => [name, id]))('%s has its mark', (name, id) => {
    expect(DAMAGE_ICONS[id]).toBeDefined();
    expect(damagePartsOf(name)).toEqual([{ text: name, type: id }]);
  });

  it.each(types.flatMap(({ id, proc }) => (proc === undefined ? [] : [[proc, id]])))(
    'the %s status takes its type’s mark',
    (proc, id) => {
      const name = library.statuses.get(proc)?.name ?? proc;
      expect(damagePartsOf(name)).toEqual([{ text: name, type: id }]);
    },
  );
});
