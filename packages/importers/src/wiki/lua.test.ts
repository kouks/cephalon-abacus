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

  it('reads a module that returns a table it kept in a local (ABA-159)', () => {
    const source = `-- comments first
      local modData = { Mods = { Serration = { MaxRank = 10 } } }
      return modData`;
    expect(luaModule(source)).toEqual({ Mods: { Serration: { MaxRank: 10 } } });
  });

  it('reads the local a module passes to a function, and a bare name as nil (ABA-332)', () => {
    const source = `local function addSharedCombos(data) return data end
      local StanceData = { Rapier = { Procs = { "", Knockdown } } }
      return addSharedCombos(StanceData)`;
    expect(luaModule(source)).toEqual({ Rapier: { Procs: ['', null] } });
  });

  it('refuses what isn’t a literal, rather than guess', () => {
    expect(() => luaModule('return { A = f() }')).toThrow(/can't read/);
    expect(() => luaModule('local a = 1')).toThrow(/returns one table/);
  });
});
