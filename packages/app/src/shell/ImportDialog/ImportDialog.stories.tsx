import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { SICARUS_ARSENAL } from '@/testing/arsenal';
import { library } from '@/testing/library';

import { DEFAULT_BUILDS } from '../builds';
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

/** The first step: a screenshot to drop, choose or paste. */
export const Screenshot: Story = {};

/** The second: what the screenshot changes, its riven's weapon and a misread name marked. */
export const Review: Story = {
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const input =
      canvasElement.ownerDocument.querySelector<HTMLInputElement>('input[accept^="image/"]');
    if (input === null) throw new Error('No image input');
    await userEvent.upload(input, new File(['png'], 'arsenal.png', { type: 'image/png' }));
    await expect(await body.findByRole('table')).toBeVisible();
  },
};
