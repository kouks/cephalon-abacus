import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { type Build, DEFAULT_BUILDS } from '../builds';
import { WarframeSection } from './WarframeSection';

const felarx = DEFAULT_BUILDS.builds[0];

const renderSection = (build: Build | undefined = felarx) => {
  const onChange = vi.fn<(build: Build) => void>();
  if (build === undefined) throw new Error('No default build');
  render(<WarframeSection library={library} build={build} gains={new Map()} onChange={onChange} />);
  return onChange;
};

it('puts a Warframe arcane on by keyboard, at its max rank, after the weapon’s modules', async () => {
  const onChange = renderSection();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement?.textContent).toContain('None');
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  const next = onChange.mock.lastCall?.[0];
  expect(next?.warframe).toEqual({ arcane1: { moduleId: 'arcane-arachne', rank: 5 } });
  expect(next?.build.modules).toEqual([{ moduleId: 'arcane-arachne', rank: 5 }]);
});

it('shows its cards, and takes one off by None', async () => {
  const arachne = { moduleId: 'arcane-arachne', rank: 5 };
  if (felarx === undefined) throw new Error('No default build');
  const onChange = renderSection({ ...felarx, warframe: { arcane1: arachne } });
  // The Select's value, its hidden native option, and the card.
  expect(screen.getAllByText('Arcane Arachne')).toHaveLength(3);
  await userEvent.click(screen.getByRole('button', { name: /Arcane 1/ }));
  await userEvent.click(screen.getByRole('option', { name: 'None' }));
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({});
});

it('takes a card off by a right-click, keeping the rest', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const arachne = { moduleId: 'arcane-arachne', rank: 5 };
  const aura = { moduleId: 'corrosive-projection', rank: 5 };
  const onChange = renderSection({ ...felarx, warframe: { aura, arcane1: arachne } });
  const card = screen.getAllByText('Corrosive Projection').at(-1);
  await userEvent.pointer({ keys: '[MouseRight]', ...(card && { target: card }) });
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({ arcane1: arachne });
});

it('folds to a line that sums it up', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const warframe = { aura: { moduleId: 'corrosive-projection', rank: 5 } };
  renderSection({ ...felarx, warframe });
  const hide = screen.getByRole('button', { name: 'Hide Warframe' });
  expect(hide.getAttribute('aria-expanded')).toBe('true');
  await userEvent.click(hide);
  expect(screen.getByText('Corrosive Projection, no arcanes')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Aura/ })).toBeNull();
  expect(screen.getByRole('button', { name: 'Show Warframe' }).getAttribute('aria-expanded')).toBe(
    'false',
  );
});
