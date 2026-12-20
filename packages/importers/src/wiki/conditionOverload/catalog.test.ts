import { describe, expect, it } from 'vitest';

import { catalogOf, modeOf } from './catalog';

/** The page's shape: a table of guns, a row written one cell a line, and the stances' table. */
const PAGE = `==Math==
{| class="wikitable"
|-
!Weapon!!Attack Name
|-
|{{Weapon|Braton}}||Normal Attack
|}

==Attack Catalog==
===Primaries===
{| class="wikitable sortable"
|-
!Weapon!!Attack Name!!Projectile Type!!Attack Unmodded Damage!!Actual CO Damage Bonus at +100%!!CO Damage Bonus Relative To Base Damage!!Math/Behavior Type!!Notes
|-
|{{Weapon|Felarx}}||Normal Attack||Projectile||760||760||100%||Multiplying
|-
|{{Weapon|Paris}}/{{Weapon|Paris Prime}}||Charged Attack||Projectile||320||160||50%||Adding||Bows
|-
|{{Weapon|Catchmoon (Primary)}} (Tremor)||Normal Attack||Projectile||216||216||100%||Multiplying
|}
===Melees===
{| class="wikitable sortable"
|-
!Weapon!!Attack Name!!Attack Unmodded Damage!!Actual CO Damage Bonus at +100%!!CO Damage Bonus Relative To Base Damage!!Math/Behavior Type!!Notes
|-
|{{Weapon|Tenet Agendus}}
|Heavy Attack Wave 1
|2800
|560
|20%
|Multiplying
|
|}
===Stances===
{| class="wikitable"
|-
!Stance!!Combo!!Notes
|-
|{{M|Cleaving Whirlwind}}||Neutral||Multiplying
|}

==Bugs==
{| class="wikitable"
|-
!Weapon!!Attack Name!!Projectile Type!!CO Damage Bonus Relative To Base Damage!!Math/Behavior Type
|-
|{{Weapon|Hek}}||Normal Attack||Hitscan||100%||Multiplying
|}`;

describe('the Condition Overload page’s Attack Catalog (ABA-261)', () => {
  it('reads each row of its tables, one cell a line or several on one', () => {
    expect(catalogOf(PAGE)).toEqual([
      { weapons: ['Felarx'], attack: 'Normal Attack', kind: 'Projectile', mode: 'multiplicative' },
      {
        weapons: ['Paris', 'Paris Prime'],
        attack: 'Charged Attack',
        kind: 'Projectile',
        mode: { partial: 0.5 },
      },
      {
        weapons: ['Tenet Agendus'],
        attack: 'Heavy Attack Wave 1',
        mode: { multiplicative: 0.2 },
      },
    ]);
  });

  it.each([
    ['Multiplying', '100%', 'multiplicative'],
    ['N/A', '0%', 'none'],
    ['Does not apply', '0%', 'none'],
    ['Adding', '50%', { partial: 0.5 }],
    ['Adding', '250%', { partial: 2.5 }],
    ['Adding', '100% or 81%', { partial: 1 }],
    ['Multiplying', '20%', { multiplicative: 0.2 }],
    ['Multiplying', '?', { problem: 'Multiplying at ?' }],
    ['Adding', '?', { problem: 'Adding at ?' }],
  ])('reads %s at %s', (behaviour, share, mode) => {
    expect(modeOf(behaviour, share)).toEqual(mode);
  });
});
