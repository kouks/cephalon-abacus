import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { cardWords, SICARUS_ARSENAL } from '@/testing/arsenal';
import { PRAEDOS_SHOT } from '@/testing/arsenalShots';
import { library } from '@/testing/library';

import { DEFAULT_BUILDS, withSlots } from '../builds';
import { ImportDialog, type ImportDialogProps } from './ImportDialog';

const build = withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
  0: { moduleId: 'primed-ravage', rank: 3 },
});

const FELARX_MODS = [
  ...cardWords('Galvanized Hell', 150, 150),
  ...cardWords('Critical Deceleratlon', 400, 150),
];

const dialog = (props: Partial<ImportDialogProps> = {}) => {
  const all: ImportDialogProps = {
    library,
    build,
    isOpen: true,
    onOpenChange: vi.fn(),
    onReplace: vi.fn(),
    readWords: vi.fn(() => Promise.resolve(FELARX_MODS)),
    ...props,
  };
  render(<ImportDialog {...all} />);
  return all;
};

const upload = async () => {
  const input = document.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  await userEvent.upload(input, new File(['png'], 'arsenal.png', { type: 'image/png' }));
};

const tilesIn = (list: string) =>
  within(screen.getByRole('list', { name: list }))
    .getAllByRole('listitem')
    .map((tile) => tile.textContent);

it('reads a screenshot, then tiles its slots as read, before anything changes', async () => {
  const { onReplace } = dialog();
  await upload();
  await screen.findByRole('list', { name: 'Mods' });
  expect(screen.getByRole('heading', { name: 'Felarx' })).toBeTruthy();
  expect(tilesIn('Mods').slice(0, 3)).toEqual([
    'Slot 1: Galvanized Hell',
    'Slot 2: Critical Deceleration, the closest name',
    'Slot 3: empty',
  ]);
  expect(tilesIn('Arcane and exilus')).toEqual(['Arcane: empty', 'Exilus: empty']);
  expect(screen.getByText('Closest match to what was read: check it')).toBeTruthy();
  expect(screen.getByText('Ranks aren’t read: each mod goes in at max rank')).toBeTruthy();
  expect(onReplace).not.toHaveBeenCalled();
});

it('names the weapon it changes to, and what it leaves out', async () => {
  const words = [...SICARUS_ARSENAL, ...cardWords('Serration', 1125, 290)];
  dialog({ readWords: () => Promise.resolve(words) });
  await upload();
  const heading = await screen.findByRole('heading', { level: 3 });
  expect(heading.textContent).toBe('Felarx replaced by Sicarus');
  expect(screen.getByText('Left out, as it doesn’t fit the Sicarus: Serration')).toBeTruthy();
});

it('shows the slot of a riven not saved, and a melee weapon’s stance (ABA-354)', async () => {
  dialog({ readWords: () => Promise.resolve(PRAEDOS_SHOT) });
  await upload();
  await screen.findByRole('list', { name: 'Mods' });
  expect(tilesIn('Mods').at(-1)).toBe('Slot 8: Riven');
  expect(screen.getByText('Stance: Sovereign Outcast')).toBeTruthy();
  expect(
    screen.getByText('Slot 8 holds a riven you haven’t saved: it stays empty till you add it'),
  ).toBeTruthy();
});

it('replaces the build with the one read, each mod at its max rank', async () => {
  const { onReplace, onOpenChange } = dialog();
  await upload();
  await userEvent.click(await screen.findByRole('button', { name: 'Replace build' }));
  expect(onReplace).toHaveBeenCalledWith(
    expect.objectContaining({
      slots: {
        0: { moduleId: 'galvanized-hell', rank: 10 },
        1: { moduleId: 'critical-deceleration', rank: 5 },
      },
    }),
  );
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it('says when a screenshot names no weapon or mod, and changes nothing', async () => {
  const { onReplace } = dialog({
    readWords: () => Promise.resolve(cardWords('Arsenal Appearance', 150, 40)),
  });
  await upload();
  expect(await screen.findByText(/No weapon or mods in it/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Replace build' })).toBeNull();
  expect(onReplace).not.toHaveBeenCalled();
});

it('says when every mod read is another weapon’s', async () => {
  const pistol = [
    ...cardWords('Galvanized Diffusion', 150, 150),
    ...cardWords('Lethal Torrent', 400, 150),
  ];
  dialog({ readWords: () => Promise.resolve(pistol) });
  await upload();
  expect(
    await screen.findByText(
      'Read Galvanized Diffusion, Lethal Torrent: none fits the Felarx. Choose the weapon they’re on, then import again.',
    ),
  ).toBeTruthy();
});
