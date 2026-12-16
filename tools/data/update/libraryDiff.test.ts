import { describe, expect, it } from 'vitest';

import { changelogOf, fixturesTouched } from './changelog.ts';
import { fieldChanges, libraryDiff } from './libraryDiff.ts';

const file = (filePath: string, gameVersion: string, items: object[]) => ({
  path: filePath,
  text: JSON.stringify({ schemaVersion: 1, gameVersion, source: 'https://x', items }),
});

const acceltra = (critChance: number, gameVersion: string) => ({
  id: 'acceltra',
  name: 'Acceltra',
  gameVersion,
  attacks: [
    { id: 'normal', critChance, damage: { slash: 8.8 } },
    { id: 'explosion', critChance: 0.32 },
  ],
});

const before = [
  file('weapons/rifles.json', '44.0', [acceltra(0.32, '44.0'), { id: 'braton', name: 'Braton' }]),
  file('statuses.json', '44.0', [{ id: 'heat', duration: 6 }]),
];
const rifles = file('weapons/rifles.json', '44.1', [
  acceltra(0.34, '44.1'),
  { id: 'braton-prime', name: 'Braton Prime' },
]);
const after = [rifles, file('statuses.json', '44.1', [{ id: 'heat', duration: 6 }])];

describe('the library diff (ABA-47)', () => {
  const diff = libraryDiff(before, after);

  it('finds what was added, removed and changed, item by item', () => {
    expect(diff.added).toEqual([{ kind: 'weapons', id: 'braton-prime', name: 'Braton Prime' }]);
    expect(diff.removed).toEqual([{ kind: 'weapons', id: 'braton', name: 'Braton' }]);
    expect(diff.changed).toEqual([
      {
        kind: 'weapons',
        id: 'acceltra',
        name: 'Acceltra',
        fields: [{ path: 'attacks[normal].critChance', before: '0.32', after: '0.34' }],
      },
    ]);
  });

  it('counts no stamp as a change, an Incarnon evolution’s inside a whole list too (ABA-491)', () => {
    const evolutions = (gameVersion: string, value: number) => ({
      incarnon: { evolutions: [{ tier: 2, choices: [{ id: 'reverie', gameVersion, value }] }] },
    });
    expect(fieldChanges(evolutions('44.1', 1), evolutions('45.0', 1))).toEqual([]);
    expect(fieldChanges(evolutions('44.1', 1), evolutions('45.0', 2))).toHaveLength(1);
  });

  it('keys a list of items by id, and keeps other lists whole', () => {
    const was = { attacks: [{ id: 'a', x: 1 }], flags: ['boss'] };
    const is = {
      attacks: [
        { id: 'b', x: 1 },
        { id: 'a', x: 1 },
      ],
      flags: ['boss', 'eximus'],
    };
    expect(fieldChanges(was, is)).toEqual([
      { path: 'attacks[b].id', before: '(none)', after: '"b"' },
      { path: 'attacks[b].x', before: '(none)', after: '1' },
      { path: 'flags', before: '["boss"]', after: '["boss","eximus"]' },
    ]);
  });

  it('writes the changelog, with the fixtures to test again', () => {
    const fixtures = [
      { name: 'T-1-baseline', text: JSON.stringify({ build: { weaponId: 'acceltra' } }) },
      { name: 'T-2-other', text: JSON.stringify({ build: { weaponId: 'lex' } }) },
    ];
    expect(changelogOf({ version: '44.1', from: ['44.0'], diff, fixtures })).toBe(
      [
        '# The library at 44.1',
        '',
        'From 44.0: 1 added, 1 removed, 1 changed.',
        '',
        '## Golden fixtures to test again',
        '',
        '- T-1-baseline: acceltra',
        '',
        '## Added',
        '',
        '- **Braton Prime** (weapons/braton-prime)',
        '',
        '## Removed',
        '',
        '- **Braton** (weapons/braton)',
        '',
        '## Changed',
        '',
        '- **Acceltra** (weapons/acceltra)',
        '  - attacks[normal].critChance: 0.32 → 0.34',
        '',
      ].join('\n'),
    );
  });

  it('says a change to a reference file touches every fixture', () => {
    const hotter = [rifles, file('statuses.json', '44.1', [{ id: 'heat', duration: 7 }])];
    const fixtures = [{ name: 'T-2-other', text: '{}' }];
    expect(fixturesTouched(libraryDiff(before, hotter), fixtures)).toEqual([
      { name: 'T-2-other', ids: ['heat'] },
    ]);
  });

  it('says a change to the riven stats touches no fixture, though one names its id', () => {
    const rivens = (b: number) => file('rivens.json', '44.1', [{ id: 'heat', b }]);
    const fixtures = [{ name: 'T-2-heat', text: '{"type":"heat"}' }];
    const diff = libraryDiff([rifles, rivens(0.01)], [rifles, rivens(0.0133)]);
    expect(diff.changed).toHaveLength(1);
    expect(fixturesTouched(diff, fixtures)).toEqual([]);
  });
});
