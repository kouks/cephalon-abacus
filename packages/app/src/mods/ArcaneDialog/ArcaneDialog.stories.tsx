import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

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
    equipped: [],
    isOpen: true,
    onOpenChange: fn(),
    onPick: fn(),
  },
  render: (args) => <Opener {...args} />,
} satisfies Meta<typeof ArcaneDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's arcanes: a click or Enter picks one and closes the dialog. */
export const Primary: Story = {};

/** The one on is left out: picking another replaces it. */
export const OneOn: Story = { args: { equipped: [moduleOf('primary-merciless')] } };

export const Secondary: Story = { args: { weapon: weaponOf('laetum') } };

export const NothingFits: Story = { args: { modules: [] } };
