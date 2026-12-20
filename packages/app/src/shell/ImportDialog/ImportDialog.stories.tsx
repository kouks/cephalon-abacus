import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { SICARUS_ARSENAL } from '@/testing/arsenal';
import { PRAEDOS_SHOT } from '@/testing/arsenalShots';
import { library } from '@/testing/library';

import { DEFAULT_BUILDS, withSlots } from '../builds';
import { ImportDialog } from './ImportDialog';

const meta = {
  title: 'Shell/ImportDialog',
  component: ImportDialog,
  args: {
    library,
    build: must(DEFAULT_BUILDS.builds[0], 'A default build'),
    isOpen: true,
    onOpenChange: fn(),
    onReplace: fn(),
    readWords: fn(() => Promise.resolve(SICARUS_ARSENAL)),
  },
} satisfies Meta<typeof ImportDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Uploads a screenshot, then waits for its slots. */
const read = async (canvasElement: HTMLElement) => {
  const body = within(canvasElement.ownerDocument.body);
  const input =
    canvasElement.ownerDocument.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  await userEvent.upload(input, new File(['png'], 'arsenal.png', { type: 'image/png' }));
  await expect(await body.findByRole('list', { name: 'Mods' })).toBeVisible();
};

/** The first step: a screenshot to drop, choose or paste. */
export const Screenshot: Story = {};

/** The second: its slots as read, its riven's weapon, and a misread name marked. */
export const Review: Story = { play: async ({ canvasElement }) => read(canvasElement) };

/** A melee weapon's: its stance under the slots, and a riven the player hasn't saved in the last. */
export const Melee: Story = {
  args: { readWords: fn(() => Promise.resolve(PRAEDOS_SHOT)) },
  play: async ({ canvasElement }) => read(canvasElement),
};

/** Over a build with mods, which replacing it loses: Replace build is a danger button. */
export const OverMods: Story = {
  args: {
    build: withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
      0: { moduleId: 'primed-ravage', rank: 3 },
    }),
  },
  play: async ({ canvasElement }) => read(canvasElement),
};
