import { describe, expect, it } from 'vitest';

import { bodyPartsTable } from './bodyParts';

const TABLE = [
  '| {{E|MOA}}<br>(and most variants, {{E|Railgun MOA|Railgun}}) || Legs (1x)<br>Gun (0.5x) || Head (1x)*<br>Fanny Pack (3x)*† ||',
  '| {{E|Juggernaut}}<br>Innate 90% Damage Reduction || Body¹ (1x)|| || Maw² (10x)',
  '| {{E|Butcher}} || Body (1x) || Head (3x) ||',
  '| {{E|Amalgam Machinist}}<br>50% Damage Reduction with shields up || Body (1x) || Head (1x)* ||',
].join('\n');

describe('the Enemy Body Parts page’s tables (ABA-162)', () => {
  const table = bodyPartsTable(TABLE);

  it('reads a row’s parts: a 1x general part is the body, * no headcrit, † no headshot', () => {
    expect(table.get('MOA')).toEqual({
      parts: [
        { id: 'body', multiplier: 1 },
        { id: 'gun', multiplier: 0.5 },
        { id: 'head', multiplier: 1, countsAs: ['head', 'weakPoint'] },
        { id: 'fanny-pack', multiplier: 3, countsAs: ['weakPoint'] },
      ],
      problems: [],
    });
  });

  it('gives a variant its row', () => {
    expect(table.get('Railgun MOA')).toBe(table.get('MOA'));
  });

  it('heads take the headcrit unless marked', () => {
    expect(table.get('Butcher')?.parts[1]).toEqual({
      id: 'head',
      multiplier: 3,
      countsAs: ['head', 'weakPoint'],
      headcrit: 2,
    });
  });

  it('reads an innate damage reduction (T-93), and says what it has no rule for', () => {
    expect(table.get('Juggernaut')?.reduction).toBe(0.9);
    expect(table.get('Juggernaut')?.problems).toEqual(['Body¹ (1x)', 'Maw² (10x)']);
    expect(table.get('Amalgam Machinist')).toMatchObject({
      problems: ['a damage reduction the table puts conditions on'],
    });
    expect(table.get('Amalgam Machinist')).not.toHaveProperty('reduction');
  });
});
