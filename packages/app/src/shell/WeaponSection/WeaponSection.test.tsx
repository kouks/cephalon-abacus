import { render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { evaluateNow } from '@/engine/evaluateNow';
import { engineNow, makeEngineNow } from '@/testing/engine';
import { library, weaponOf } from '@/testing/library';

import { type Build, DEFAULT_BUILDS, withSlots } from '../builds';
import { withWeapon } from '../withWeapon';
import { WeaponSection } from './WeaponSection';

const BARE = must(DEFAULT_BUILDS.builds[0], 'A default build');

const section = (build = BARE) => {
  const onChange = vi.fn<(build: Build) => void>();
  render(
    <WeaponSection
      library={library}
      engine={engineNow}
      build={build}
      buildName="A · Felarx"
      gains={{ byId: new Map() }}
      onChange={onChange}
      rivens={{ onOpenChange: vi.fn() }}
    />,
  );
  return onChange;
};

const lastSlots = (onChange: ReturnType<typeof section>) => onChange.mock.lastCall?.[0].slots;

/** The section on a build it keeps, so one change follows another. */
const Kept = ({ onChange }: { readonly onChange: (build: Build) => void }) => {
  const [build, setBuild] = useState(BARE);
  const handleChange = (next: Build) => {
    setBuild(next);
    onChange(next);
  };
  return (
    <WeaponSection
      library={library}
      engine={engineNow}
      build={build}
      buildName="A · Felarx"
      gains={{ byId: new Map() }}
      onChange={handleChange}
      rivens={{ onOpenChange: vi.fn() }}
    />
  );
};

it('starts with the picker folded, which a slot opens, the exilus too, and lists mods', async () => {
  section();
  expect(screen.queryByRole('searchbox')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Add mod, Slot 2, empty' }));
  expect(screen.getByRole('searchbox', { name: 'Search mods' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Hide mods' }));
  await userEvent.click(screen.getByRole('button', { name: 'Add exilus mod, Exilus, empty' }));
  expect(screen.getByRole('searchbox', { name: 'Search mods' })).toBeTruthy();
});

it('shows each slot’s kind of mods as it is pressed', async () => {
  section();
  await userEvent.click(screen.getByRole('button', { name: 'Show mods' }));
  const kind = (name: string) => screen.getByRole('radio', { name }).getAttribute('aria-checked');
  expect(kind('Damage')).toBe('true');
  await userEvent.click(screen.getByRole('button', { name: 'Add exilus mod, Exilus, empty' }));
  expect(kind('Exilus')).toBe('true');
  expect(screen.queryByRole('row', { name: /^Point Blank/ })).toBeNull();
  expect(screen.getByRole('row', { name: /^Shell Compression/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Add mod, Slot 3, empty' }));
  expect(kind('Damage')).toBe('true');
  expect(screen.getByRole('row', { name: /^Point Blank/ })).toBeTruthy();
  expect(screen.queryByRole('row', { name: /^Shell Compression/ })).toBeNull();
});

it('puts a mod picked with the exilus pressed in the exilus, or else in the first free slot', async () => {
  const onChange = section();
  await userEvent.click(screen.getByRole('button', { name: 'Add exilus mod, Exilus, empty' }));
  // Pressing Exilus again clears the filter, so both kinds show.
  await userEvent.click(screen.getByRole('radio', { name: 'Exilus' }));
  const search = screen.getByRole('searchbox', { name: 'Search mods' });
  // Pasted, not typed: each key re-renders every mod, which took CI past its 5 s under coverage.
  await userEvent.click(search);
  await userEvent.paste('point blank');
  await userEvent.click(screen.getByRole('row', { name: /^Point Blank/ }));
  expect(lastSlots(onChange)).toEqual({ '0': { moduleId: 'point-blank', rank: 5 } });
  await userEvent.clear(search);
  await userEvent.paste('shell compression');
  await userEvent.click(screen.getByRole('row', { name: /^Shell Compression/ }));
  expect(lastSlots(onChange)).toEqual({ exilus: { moduleId: 'shell-compression', rank: 5 } });
});

it('moves on to the first empty slot after a pick, and marks the slot it fills next', async () => {
  const onChange = vi.fn<(build: Build) => void>();
  render(<Kept onChange={onChange} />);
  const slot = (name: RegExp) => screen.getByRole('button', { name });
  const said = (button: HTMLElement) =>
    (button.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent)
      .join(' ');
  await userEvent.click(slot(/^Add mod, Slot 3, empty/));
  expect(said(slot(/^Add mod, Slot 3, empty/))).toBe('The next mod picked goes here');
  const search = screen.getByRole('searchbox', { name: 'Search mods' });
  for (const [typed, row] of [
    ['point blank', /^Point Blank/],
    ['blaze', /^Blaze/],
    ['charged shell', /^Charged Shell/],
  ] as const) {
    await userEvent.click(search);
    await userEvent.clear(search);
    await userEvent.paste(typed);
    await userEvent.click(screen.getByRole('row', { name: row }));
  }
  const slots = Object.entries(lastSlots(onChange) ?? {}).map(([at, mod]) => [at, mod?.moduleId]);
  expect(Object.fromEntries(slots)).toEqual({ 2: 'point-blank', 0: 'blaze', 1: 'charged-shell' });
  expect(said(slot(/^Add mod, Slot 4, empty/))).toBe('The next mod picked goes here');
  expect(said(slot(/^Add mod, Slot 5, empty/))).toBe('');
});

it('opens a dialog of arcanes from the arcane slot, and closes it on the one picked', async () => {
  const onChange = section();
  await userEvent.click(screen.getByRole('button', { name: 'Add arcane, Arcane, empty' }));
  const dialog = screen.getByRole('dialog', { name: 'Arcanes for Felarx' });
  await userEvent.click(within(dialog).getByRole('row', { name: /^Primary Merciless/ }));
  expect(lastSlots(onChange)).toEqual({ arcane: { moduleId: 'primary-merciless', rank: 5 } });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('empties the arcane slot from its dialog, which closes', async () => {
  const onChange = section(withSlots(BARE, { arcane: { moduleId: 'primary-merciless', rank: 5 } }));
  await userEvent.click(screen.getByRole('button', { name: 'Arcane: Primary Merciless, rank 5' }));
  await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(lastSlots(onChange)).toEqual({});
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('empties the arcane slot on a right-click, without opening the dialog', async () => {
  const onChange = section(withSlots(BARE, { arcane: { moduleId: 'primary-merciless', rank: 5 } }));
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('button', { name: 'Arcane: Primary Merciless, rank 5' }),
  });
  expect(lastSlots(onChange)).toEqual({});
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('writes an Incarnon weapon’s evolutions into its build, from a fold that starts folded', async () => {
  const onChange = section();
  expect(screen.queryByRole('radio', { name: 'Devastating Attrition' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Show Incarnon' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Devastating Attrition' }));
  expect(onChange.mock.lastCall?.[0].build.evolutions).toEqual(['felarx-devastating-attrition']);
});

it('has no Incarnon for a weapon without a form', () => {
  section({ ...BARE, build: { ...BARE.build, weaponId: 'hek' } });
  expect(screen.queryByRole('region', { name: 'Incarnon' })).toBeNull();
});

it('adds a riven from its dialog: the engine keeps it, and it goes in the first free slot (ABA-352)', async () => {
  const engine = makeEngineNow();
  const onChange = vi.fn<(build: Build) => void>();
  render(
    <WeaponSection
      library={library}
      engine={engine}
      build={BARE}
      buildName="A · Felarx"
      gains={{ byId: new Map() }}
      onChange={onChange}
      rivens={{ onOpenChange: vi.fn() }}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Add riven' }));
  const dialog = screen.getByRole('dialog', { name: 'Add riven' });
  for (const [place, name, value] of [
    ['Positive 1', 'Critical Chance', '110'],
    ['Positive 2', 'Multishot', '150'],
  ] as const) {
    await userEvent.click(within(dialog).getByRole('button', { name: new RegExp(place) }));
    await userEvent.click(screen.getByRole('option', { name }));
    await userEvent.type(within(dialog).getByRole('textbox', { name }), value);
    await userEvent.tab();
  }
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save and equip' }));
  await waitFor(() => {
    expect(lastSlots(onChange)?.['0']).toEqual({
      moduleId: expect.stringMatching(/^user:riven-/) as unknown,
      rank: 8,
    });
  });
  const id = lastSlots(onChange)?.['0']?.moduleId ?? '';
  expect((await engine.library()).modules.get(id)?.name).toBe('Felarx Saticron');
  expect(screen.queryByRole('dialog', { name: 'Add riven' })).toBeNull();
});

it('opens Import a build from its button in the head (ABA-109)', async () => {
  section();
  await userEvent.click(screen.getByRole('button', { name: 'Import' }));
  expect(screen.getByRole('dialog', { name: 'Import a build' })).toBeTruthy();
});

/** The section with the engine's numbers, so its weapon card shows. */
const withStats = (weaponId: string, patch: Partial<Build['build']> = {}) => {
  const onChange = vi.fn<(build: Build) => void>();
  const build = { ...BARE, build: { ...BARE.build, weaponId, ...patch } };
  const scenario = { ...DEFAULT_BUILDS.shared, build: build.build };
  render(
    <WeaponSection
      library={library}
      engine={engineNow}
      build={build}
      buildName="A · Felarx"
      attacks={evaluateNow(scenario, library).byAttack}
      gains={{ byId: new Map() }}
      onChange={onChange}
      rivens={{ onOpenChange: vi.fn() }}
    />,
  );
  return onChange;
};

it('has a Valence bonus for a Kuva weapon alone, which writes the build’s', async () => {
  const onChange = withStats('kuva-hek');
  await userEvent.click(screen.getByRole('button', { name: /Valence bonus, element$/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Radiation' }));
  expect(onChange.mock.lastCall?.[0].build.progenitor).toEqual({ element: 'radiation', pct: 0.6 });
});

it('has no Valence bonus for a weapon that can’t carry one', () => {
  withStats('felarx');
  expect(screen.getByRole('button', { name: /Firing mode$/ })).toBeTruthy();
  expect(screen.queryByRole('group', { name: 'Valence bonus' })).toBeNull();
});

it('has the Melee button in place of a firing mode for a melee weapon, which writes its build', async () => {
  const onChange = withStats('gram-prime');
  expect(screen.queryByRole('button', { name: /Firing mode$/ })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Normal attack, No stance' }));
  await userEvent.click(screen.getByRole('button', { name: /Stance/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Cleaving Whirlwind' }));
  expect(onChange.mock.lastCall?.[0].build.stance?.id).toBe('cleaving-whirlwind');
});

it('offers a heavy attack on Tennokai with a Tennokai mod on the build alone (ABA-428)', async () => {
  withStats('gram-prime', { modules: [{ moduleId: 'disciplines-merit' }] });
  await userEvent.click(screen.getByRole('button', { name: 'Normal attack, No stance' }));
  expect(screen.getByRole('switch', { name: 'Heavy on Tennokai' })).toBeTruthy();
});

it('has no heavy attack on Tennokai without a Tennokai mod', async () => {
  withStats('gram-prime', { modules: [{ moduleId: 'pressure-point' }] });
  await userEvent.click(screen.getByRole('button', { name: 'Normal attack, No stance' }));
  expect(screen.queryByRole('switch', { name: 'Heavy on Tennokai' })).toBeNull();
});

it('has 10 more capacity with a named stance in its slot, and none more without', () => {
  withStats('gram-prime', { stance: { id: 'cleaving-whirlwind' } });
  const meter = screen.getByRole('meter', { name: 'Capacity' });
  expect(meter.getAttribute('aria-valuetext')).toBe('0 of 70');
});

it('has no Add riven for an exalted weapon, which the game has no rivens for (ABA-632)', () => {
  section(withWeapon(BARE, weaponOf('whipclaw-prime'), library));
  expect(screen.getByRole('button', { name: 'Import' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Add riven' })).toBeNull();
});
