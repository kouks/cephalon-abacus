import { describe, expect, it } from 'vitest';

import { luaModule } from './lua';

describe('a wiki data module, as plain data (ABA-155)', () => {
  it('reads keyed tables, lists, strings with escapes, numbers and math.huge', () => {
    const source = `return {
      ["AX-52"] = { Damage = { Puncture = 40 }, Tags = { "A", "B" }, Name = "Say \\"hi\\"", N = -2 },
      Ignis = { FireRate = math.huge, Silent = false, [1] = 7 },
    }`;
    expect(luaModule(source)).toEqual({
      'AX-52': { Damage: { Puncture: 40 }, Tags: ['A', 'B'], Name: 'Say "hi"', N: -2 },
      Ignis: { FireRate: Infinity, Silent: false, 1: 7 },
    });
  });

  it('refuses what isn’t a literal, rather than guess', () => {
    expect(() => luaModule('return { A = f() }')).toThrow(/can't read/);
    expect(() => luaModule('local a = 1')).toThrow(/returns one table/);
  });
});
