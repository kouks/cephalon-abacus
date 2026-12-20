import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { library, moduleOf, weaponOf } from '@/testing/library';
import { Button } from '@/ui/Button/Button';

import { ArcaneDialog, type ArcaneDialogProps } from './ArcaneDialog';

/** A button that opens it, as the arcane slot does. */
const Opener = (args: ArcaneDialogProps) => {
  const [isOpen, setOpen] = useState(args.isOpen);
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    args.onOpenChange(next);
  };
  return (
    <>
      <Button onPress={() => handleOpenChange(true)}>Add arcane</Button>
      <ArcaneDialog {...args} isOpen={isOpen} onOpenChange={handleOpenChange} />
    </>
  );
};

const meta = {
  title: 'Mods/ArcaneDialog',
  component: ArcaneDialog,
  args: {
    weapon: weaponOf('felarx'),
    modules: [...library.modules.values()],
    equipped: [moduleOf('primary-merciless')],
    inSlot: { mod: moduleOf('primary-merciless'), rank: 5 },
    isOpen: true,
    onOpenChange: fn(),
    onPick: fn(),
    onRemove: fn(),
  },
  render: (args) => <Opener {...args} />,
} satisfies Meta<typeof ArcaneDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

const EMPTY = { equipped: [], inSlot: undefined };

/** The arcane on comes first, left out of the list: picking another replaces it. */
export const FilledSlot: Story = {};

export const EmptySlot: Story = { args: EMPTY };

/** Found by text, by name or by a group's title: Enter picks the first. */
export const Searched: Story = {
  play: async () => {
    await userEvent.keyboard('reload');
  },
};

export const NothingFound: Story = {
  play: async () => {
    await userEvent.keyboard('serration');
  },
};

export const Secondary: Story = { args: { ...EMPTY, weapon: weaponOf('laetum') } };

export const NothingFits: Story = { args: { ...EMPTY, modules: [] } };
