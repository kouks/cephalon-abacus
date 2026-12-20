import { must } from '@abacus/data/assert';
import { expect, it, vi } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { FEATURED_LINKS } from '@/landing/featuredLinks';
import { featuredFightOf } from '@/landing/featuredRead';
import { DEFAULT_BUILDS } from '@/shell/builds';
import { scenarioOf } from '@/shell/sharedWrites';
import { library, weaponOf } from '@/testing/library';

import { ownDamageOf } from './valence';
import { attackRowsOf } from './weaponText';

// It evaluates every featured build on the main thread: with coverage, CI takes over 5 s.
vi.setConfig({ testTimeout: 20_000 });

type Fight = Pick<Awaited<ReturnType<typeof featuredFightOf>>, 'scenario' | 'library'>;

/** Each firing mode's rows on the card, as the card makes them. */
const cardRowsOf = ({ scenario, library: own }: Fight) => {
  const weapon = must(own.weapons.get(scenario.build.weaponId), 'no weapon');
  return evaluateNow(scenario, own).byAttack.flatMap((attack) => {
    const progenitor = scenario.build.progenitor ?? weapon.progenitor;
    const damage = ownDamageOf(weapon, attack.attackId, progenitor);
    return attackRowsOf(attack, damage, weapon.melee !== undefined);
  });
};

const SHARED = DEFAULT_BUILDS.shared;

/** A weapon with these mods on the neutral dummy, every switch on: its first mode's rows. */
const rowsOf = (weaponId: string, moduleIds: readonly string[], change: object = {}) => {
  const build = {
    weaponId,
    modules: moduleIds.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'on', overrides: [] },
    elementOrder: [],
    ...change,
  } as const;
  const shared = { ...SHARED, enemy: { ...SHARED.enemy, id: 'neutral-dummy', level: 1 } };
  const [attack] = evaluateNow(scenarioOf(shared, build, library), library).byAttack;
  const damage = weaponOf(weaponId).attacks[0]?.damage ?? {};
  return attack === undefined ? [] : attackRowsOf(attack, damage);
};

const sumsOf = (rows: ReturnType<typeof rowsOf>, label: string) =>
  rows.find((row) => row.label === label)?.sums;

it('closes every changed row of a real build on its value, as its row shows it (ABA-583)', async () => {
  const featured = await Promise.all(FEATURED_LINKS.map(featuredFightOf));
  const own = DEFAULT_BUILDS.builds.map(({ build }) => ({
    scenario: scenarioOf(SHARED, build, library),
    library,
  }));
  const changed = [...featured, ...own].flatMap(cardRowsOf).filter((row) => row.isChanged);
  expect(changed.length).toBeGreaterThan(30);
  for (const { label, value, sums } of changed) {
    expect(sums?.at(-1)?.result, label).toBe(value);
  }
});

const SOMA = ['serration', 'cryo-rounds', 'infected-clip'];

it('reads damage as its modded base, then every bonus a type adds', () => {
  expect(sumsOf(rowsOf('soma-prime', SOMA), 'Damage')).toEqual([
    {
      rows: [
        { name: 'Base', amount: '12' },
        { name: 'Serration', amount: '+165%' },
      ],
      sum: '12 × (1 + 165%)',
      result: '31.8',
    },
    {
      rows: [
        { name: 'Cryo Rounds', note: 'Cold', amount: '+90%' },
        { name: 'Infected Clip', note: 'Toxin', amount: '+90%' },
      ],
      sum: '31.8 × (1 + 180%)',
      result: '89',
    },
  ]);
});

it('reads an element as the modded base times its sources, with their types', () => {
  expect(sumsOf(rowsOf('soma-prime', SOMA), 'Viral')).toEqual([
    {
      rows: [
        { name: 'Modded base damage', amount: '31.8' },
        { name: 'Cryo Rounds', note: 'Cold', amount: '+90%' },
        { name: 'Infected Clip', note: 'Toxin', amount: '+90%' },
      ],
      sum: '31.8 × 180%',
      result: '57.2',
    },
  ]);
});

it('says a bow counts its fire rate bonuses twice', () => {
  const [block] = sumsOf(rowsOf('cernos-prime', ['vile-acceleration']), 'Fire rate') ?? [];
  expect(block?.rows[1]).toEqual({
    name: 'Vile Acceleration',
    note: 'twice, on a bow',
    amount: '+180%',
  });
  expect(block?.sum).toBe('1/s × (1 + 180%)');
});

it('says how much of a multishot bonus the Phage’s beams take', () => {
  const [block] = sumsOf(rowsOf('phage', ['hells-chamber']), 'Multishot') ?? [];
  expect(block?.rows[1]).toEqual({
    name: "Hell's Chamber",
    note: '85.7% of +120%',
    amount: '+102.9%',
  });
  expect(block?.sum).toBe('7 × (1 + 102.9%)');
  expect(block?.result).toBe('14.2');
});

it('reads a magazine in tenths, then in whole rounds: 45 × 1.3 is 58', () => {
  expect(sumsOf(rowsOf('braton', ['magazine-warp']), 'Magazine')?.slice(1)).toEqual([
    { rows: [], sum: '58.5, in whole rounds', result: '58' },
  ]);
});

it('reads the holstered reload as one over the share refilled a second', () => {
  const rows = rowsOf('tenet-envoy', [], { holsterReload: true });
  expect(sumsOf(rows, 'Reload, holstered')).toEqual([
    { rows: [{ name: 'Innate', amount: '+12.5%' }], sum: '1 ÷ 12.5% a second', result: '8 s' },
  ]);
});
