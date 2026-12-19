import { describe, expect, it } from 'vitest';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const chains = [...library.weapons.values()].flatMap(({ id, attacks, incarnon }) =>
  [...attacks, ...(incarnon?.attacks ?? [])].flatMap(({ id: attack, beam }) =>
    beam?.chain === undefined ? [] : [[`${id} ${attack}`, beam] as const],
  ),
);

/** Targets, metres, share and whether each starts from the one before, then the ramp's start. */
const lines = chains.map(([name, { chain, rampStartPct, radius }]) => {
  const { targets = 0, range = 0, share = 0, hops = false } = chain ?? {};
  const around = radius === undefined ? '' : `, ${String(radius)} m wide`;
  const each = hops ? 'of the last' : 'of the beam';
  return `${name}: ${String(targets)} within ${String(range)} m at ${String(share)} ${each}, from ${String(rampStartPct)}${around}`;
});

describe('the beams that chain (BIBLE §18)', () => {
  it('are the wiki’s chaining weapons, as their pages have them (ABA-154)', () => {
    expect(lines.sort()).toEqual([
      'amprex normal: 3 within 10 m at 0.5 of the last, from 0.3',
      'atomos normal: 3 within 7 m at 0.75 of the last, from 0.35',
      'basmu held: 5 within 7 m at 0.5 of the last, from 0.2',
      'boar incarnon-form: 2 within 10 m at 0.8 of the last, from 0.2',
      'boar-prime incarnon-form: 2 within 10 m at 0.8 of the last, from 0.2',
      'kuva-nukor normal: 2 within 9 m at 0.5 of the beam, from 0.3',
      'tenet-cycron normal: 2 within 7 m at 0.6 of the beam, from 0.3',
      'tenet-glaxion normal: 3 within 8 m at 0.5 of the last, from 0.2',
      'torid incarnon-form: 5 within 7 m at 0.75 of the last, from 0.2, 2.3 m wide',
    ]);
  });
});
