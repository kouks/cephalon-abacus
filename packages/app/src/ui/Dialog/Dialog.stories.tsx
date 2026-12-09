import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { Button } from '../Button/Button';
import { NumberField } from '../NumberField/NumberField';
import { TextField } from '../TextField/TextField';
import { Dialog, type DialogProps } from './Dialog';

/** A button that opens it, as a screen would. */
const Opener = (args: DialogProps) => {
  const [isOpen, setOpen] = useState(args.isOpen);
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    args.onOpenChange(next);
  };
  return (
    <>
      <Button onPress={() => handleOpenChange(true)}>Open {args.title.toLowerCase()}</Button>
      <Dialog {...args} isOpen={isOpen} onOpenChange={handleOpenChange} />
    </>
  );
};

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog,
  args: {
    title: 'Save build',
    isOpen: true,
    onOpenChange: fn(),
    children: <TextField label="Build name" defaultValue="Viral crit" />,
    actions: <Button variant="primary">Save build</Button>,
  },
  render: (args) => <Opener {...args} />,
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A form: medium. */
export const Medium: Story = {};

export const Closed: Story = { args: { isOpen: false } };

/** The target dialog: large, filled in by ABA-181. */
export const Large: Story = {
  args: {
    title: 'Target',
    size: 'lg',
    children: <NumberField label="Level" defaultValue={165} />,
    actions: <Button variant="primary">Use this target</Button>,
  },
};
