import { describe, expect, it } from 'vitest';

import { felarxRiven } from '@/testing/userRiven';

import { byName, deletionText } from './keptRivens';

describe('the rivens kept (ABA-493)', () => {
  it('are listed by name, whatever their weapon', () => {
    const named = (name: string) => ({ ...felarxRiven, id: `user:${name}`, name });
    const rivens = [
      named('Torid Visi-ata'),
      named('Felarx Critatis'),
      named('Arca Plasmor Hexatis'),
    ];
    expect(byName(rivens).map(({ name }) => name)).toEqual([
      'Arca Plasmor Hexatis',
      'Felarx Critatis',
      'Torid Visi-ata',
    ]);
  });

  it('say which builds a deleted one comes off, as their tabs name them', () => {
    expect(deletionText([])).toBe("This can't be undone.");
    expect(deletionText(['A · Felarx'])).toBe(
      "It comes off 1 build: A · Felarx. This can't be undone.",
    );
    expect(deletionText(['A · Felarx', 'C · Felarx crit'])).toBe(
      "It comes off 2 builds: A · Felarx and C · Felarx crit. This can't be undone.",
    );
  });
});
