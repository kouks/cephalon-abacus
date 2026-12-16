import { describe, expect, it } from 'vitest';

import { evolutionTableOf, linesFor } from './table';
import { plainOf } from './wikitext';

/** A Genesis page's shapes: two variants, a value each or one for both, a challenge row, a broken quote. */
const GENESIS = `Intro.
===Evolutions===
{{clr}}
{| class="wikitable sortable stickyHeader"
|+
|-
! colspan="3" | Evolution
! class=unsortable | {{Weapon|Braton}}
! class=unsortable | {{Weapon|Braton Prime|Prime}}
! class=unsortable | Notes
|-
! EVO1
| style="text-align:center;" | Incarnon Form [[File:Form.png|64px|center]]
|
* Weakpoint hits charge Incarnon Transmutation.
| style="text-align:center;" colspan="2" | -
|
* The form's notes.
|-
! colspan="3" | Evolution Challenge !! colspan="3" | Complete a solo mission.
|-
! rowspan="2 | EVO2
| style="white-space: nowrap;" | '''Daring Reverie''' [[File:Reverie.png|64px|center]]
|
* Increase Base Damage by '''+X'''.
* With [[Channeled Abilities|Channeled Ability]] active: '''+50%''' Ammo Efficiency
| style="text-align:center" | x = 24
| style="text-align:center" | X = 4
|
* Notes.
|-
| style="white-space: nowrap;" | '''Kinetic Battle''' [[File:Recoil.png|64px|center]]
|
* '''-50%''' Weapon [[Recoil]].
| colspan="2" style="text-align:center" | -
| -
|}

==Patch History==`;

/** An Incarnon weapon's own page names no variants: Onos's. */
const OWN = `=== Evolutions ===
{| class="wikitable"
|-
! colspan="3" | Evolution
! Notes
|-
! rowspan="1" | EVO2
| style="text-align:center;" | '''Rapid Wrath''' [[File:FireRate.png|64px|center]]
|
* '''+25%''' Fire Rate
| style="text-align:center" | -
|}`;

describe('a page’s Evolutions table (ABA-260)', () => {
  const table = evolutionTableOf(GENESIS, 'Braton Incarnon Genesis');

  it('names the variants its header lists', () => {
    expect(table.variants).toEqual(['Braton', 'Braton Prime']);
  });

  it('reads the form’s lines, tier 1 (ABA-481)', () => {
    expect(table.form).toEqual(['Weakpoint hits charge Incarnon Transmutation.']);
  });

  it('reads each choice from tier 2, each variant’s values in its lines', () => {
    expect(table.choices.map(({ tier, name }) => [tier, name])).toEqual([
      [2, 'Daring Reverie'],
      [2, 'Kinetic Battle'],
    ]);
    const [reverie, battle] = table.choices;
    expect(reverie && linesFor(reverie, 1)).toEqual([
      'Increase Base Damage by +4.',
      'With Channeled Ability active: +50% Ammo Efficiency',
    ]);
    expect(battle && linesFor(battle, 0)).toEqual(['-50% Weapon Recoil.']);
  });

  it('reads a value whose key is in lower case, as Obex’s page has it (ABA-481)', () => {
    const [reverie] = table.choices;
    expect(reverie && linesFor(reverie, 0)[0]).toBe('Increase Base Damage by +24.');
  });

  it('is the page’s own weapon’s where it names none', () => {
    const own = evolutionTableOf(OWN, 'Onos');
    expect(own.variants).toEqual(['Onos']);
    expect(own.choices.map(({ name, lines }) => [name, lines])).toEqual([
      ['Rapid Wrath', ['+25% Fire Rate']],
    ]);
  });

  it.each([
    ["{{WF|Nekros|Nekros's}} {{A|Desecrate}}", "Nekros's Desecrate"],
    ["'''+40%''' {{D|Heat}} [[Damage Falloff]]", '+40% Heat Damage Falloff'],
    ['X = 18%<br>Y = 0.2x [[File:A.png|64px]]', 'X = 18% Y = 0.2x'],
  ])('reads %s as %s', (text, words) => {
    expect(plainOf(text)).toBe(words);
  });
});
