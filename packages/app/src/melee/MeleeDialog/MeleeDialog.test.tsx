import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { meleeContextOf } from '@/testing/melee';
import { scenarioOf } from '@/testing/scenario';

import { MeleeDialog } from './MeleeDialog';

type Build = Scenario['build'];

const buildOf = (weaponId: string, build: Partial<Build> = {}) =>
  scenarioOf({ weaponId, ...build }).build;

const STANCELESS = { stance: { id: 'stanceless-heavy-blade', combo: 'neutral' as const } };

const dialog = (build: Build, { hasTennokai = false, onHeadshotsChange = vi.fn() } = {}) => {
  const onChange = vi.fn<(next: Build) => void>();
  render(
    <MeleeDialog
      build={build}
      context={{ ...meleeContextOf(build.weaponId), hasTennokai }}
      buildName="A · Gram Prime"
      isOpen
      onOpenChange={vi.fn()}
      onChange={onChange}
      headshots={0.15}
      onHeadshotsChange={onHeadshotsChange}
    />,
  );
  return onChange;
};

const pick = async (field: RegExp, option: string) => {
  await userEvent.click(screen.getByRole('button', { name: field }));
  await userEvent.click(screen.getByRole('option', { name: option }));
};

it('puts a stance in the slot, which adds capacity, and takes it out with None', async () => {
  const onChange = dialog(buildOf('gram-prime', STANCELESS));
  expect(screen.queryByText('+10 capacity')).toBeNull();
  await pick(/Stance/, 'Cleaving Whirlwind');
  expect(onChange.mock.lastCall?.[0].stance).toEqual({
    id: 'cleaving-whirlwind',
    combo: 'neutral',
  });
});

it('says None writes the class’s own combos, and that a named stance adds capacity', async () => {
  const onChange = dialog(buildOf('gram-prime', { stance: { id: 'cleaving-whirlwind' } }));
  expect(screen.getByText('+10 capacity')).toBeTruthy();
  await pick(/Stance/, 'None');
  expect(onChange.mock.lastCall?.[0].stance?.id).toBe('stanceless-heavy-blade');
});

it('offers the stance’s combos by input and name, only where they differ', async () => {
  const onChange = dialog(buildOf('gram-prime', { stance: { id: 'cleaving-whirlwind' } }));
  const combos = screen.getByRole('radiogroup', { name: 'Combo' });
  expect(within(combos).getByRole('radio', { name: /Forward\s*Broken Bull/ })).toBeTruthy();
  await userEvent.click(within(combos).getByRole('radio', { name: /Block\s*Drifting Stampede/ }));
  expect(onChange.mock.lastCall?.[0].stance).toEqual({ id: 'cleaving-whirlwind', combo: 'block' });
});

it('offers no choice of combos where every input swings the same', () => {
  dialog(buildOf('gram-prime', STANCELESS));
  expect(screen.queryByRole('radiogroup', { name: 'Combo' })).toBeNull();
});

it('swings a heavy attack, which drops the heavy rule and has no field for it', async () => {
  const onChange = dialog(buildOf('gram-prime', { ...STANCELESS, heavyAt: 6 }));
  await pick(/Attack/, 'Heavy');
  expect(onChange.mock.lastCall?.[0]).toMatchObject({ attackId: 'heavy' });
  expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('heavyAt');
});

it('has no heavy rule or combo for a heavy attack', () => {
  dialog(buildOf('gram-prime', { attackId: 'heavy', stance: { id: 'cleaving-whirlwind' } }));
  expect(screen.queryByRole('button', { name: /Heavy attack/ })).toBeNull();
  expect(screen.queryByRole('radiogroup', { name: 'Combo' })).toBeNull();
});

it('heavy attacks at a multiplier, and never', async () => {
  const onChange = dialog(buildOf('gram-prime', STANCELESS));
  await pick(/Heavy attack/, 'At 12x combo');
  expect(onChange.mock.lastCall?.[0].heavyAt).toBe(12);
});

it('heavy attacks only to turn a melee Incarnon form on, offered straight after Never (ABA-386)', async () => {
  const onChange = dialog(
    buildOf('innodem', { stance: { id: 'stanceless-dagger', combo: 'neutral' } }),
  );
  await userEvent.click(screen.getByRole('button', { name: /Heavy attack/ }));
  const options = screen.getAllByRole('option').map(({ textContent }) => textContent);
  expect(options.slice(0, 3)).toEqual(['Never', 'To activate Incarnon', 'At 1x combo']);
  await userEvent.click(screen.getByRole('option', { name: 'To activate Incarnon' }));
  expect(onChange.mock.lastCall?.[0].heavyAt).toBe('form');
});

it('offers no heavy attack for a form where the weapon has none', async () => {
  dialog(buildOf('gram-prime', STANCELESS));
  await userEvent.click(screen.getByRole('button', { name: /Heavy attack/ }));
  expect(screen.queryByRole('option', { name: 'To activate Incarnon' })).toBeNull();
});

it('heavy attacks on every Tennokai opportunity with a Tennokai mod (ABA-428)', async () => {
  const onChange = dialog(buildOf('gram-prime', STANCELESS), { hasTennokai: true });
  await userEvent.click(screen.getByRole('button', { name: /Heavy on Tennokai/ }));
  const options = screen.getAllByRole('option').map(({ textContent }) => textContent);
  expect(options).toEqual(['Never', 'Every opportunity']);
  await userEvent.click(screen.getByRole('option', { name: 'Every opportunity' }));
  expect(onChange.mock.lastCall?.[0].heavyOnOpportunity).toBe(true);
});

it('heavy attacks on Tennokai only to turn a melee Incarnon form on, where it has one (ABA-604)', async () => {
  const onChange = dialog(
    buildOf('innodem', { stance: { id: 'stanceless-dagger', combo: 'neutral' } }),
    { hasTennokai: true },
  );
  await pick(/Heavy on Tennokai/, 'To activate Incarnon');
  expect(onChange.mock.lastCall?.[0].heavyOnOpportunity).toBe('form');
});

it('stops heavy attacking on Tennokai, which leaves it out of the build', async () => {
  const build = buildOf('gram-prime', { ...STANCELESS, heavyOnOpportunity: true });
  const onChange = dialog(build, { hasTennokai: true });
  await pick(/Heavy on Tennokai/, 'Never');
  expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('heavyOnOpportunity');
});

it('has no Heavy on Tennokai without a Tennokai mod, or on a heavy attack, which drops it', async () => {
  dialog(buildOf('gram-prime', STANCELESS));
  expect(screen.queryByRole('button', { name: /Heavy on Tennokai/ })).toBeNull();
  const build = buildOf('gram-prime', { ...STANCELESS, heavyOnOpportunity: true });
  const onChange = dialog(build, { hasTennokai: true });
  await pick(/Attack/, 'Heavy');
  expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('heavyOnOpportunity');
});

it('starts the fight at a combo, as the game says it', async () => {
  const onChange = dialog(buildOf('gram-prime', { ...STANCELESS, combo: 47 }));
  expect(screen.getByText('47 hits · 3x')).toBeTruthy();
  await userEvent.click(screen.getByRole('textbox', { name: 'Starting combo' }));
  await userEvent.keyboard('{ArrowUp}');
  expect(onChange.mock.lastCall?.[0].combo).toBe(48);
});

it('lists a glaive’s six firing modes in a Select', async () => {
  const onChange = dialog(buildOf('glaive-prime'));
  expect(screen.queryByRole('radio', { name: 'Throw' })).toBeNull();
  await pick(/Attack/, 'Charged throw');
  expect(onChange.mock.lastCall?.[0].attackId).toBe('charged-throw');
});

it('sets how many hits land on the head, 15% again where it is cleared (ABA-661)', async () => {
  const onHeadshotsChange = vi.fn();
  dialog(buildOf('gram-prime', STANCELESS), { onHeadshotsChange });
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: /Headshots/ });
  expect(field.value).toBe('15%');
  await userEvent.click(field);
  await userEvent.keyboard('{ArrowUp}');
  expect(onHeadshotsChange).toHaveBeenLastCalledWith(0.2);
  await userEvent.clear(field);
  await userEvent.tab();
  expect(onHeadshotsChange).toHaveBeenLastCalledWith(0.15);
});
