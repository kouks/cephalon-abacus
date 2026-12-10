import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import type { Polarity } from '@abacus/data/schema/module';

import { Polarizer } from './Polarizer';

const meta = {
  title: 'Mods/Polarizer',
  component: Polarizer,
  args: { slotLabel: 'Slot 1', polarity: 'madurai', onChange: fn() },
  decorators: [
    (Story) => (
      <div style={{ position: 'relative', width: 152, height: 100, marginLeft: 320 }}>
        <Story />
      </div>
    ),
  ],
  render: (args) => {
    const Stateful = () => {
      const [polarity, setPolarity] = useState<Polarity | undefined>(args.polarity);
      return (
        <Polarizer
          {...args}
          polarity={polarity}
          onChange={(next) => {
            setPolarity(next === 'none' ? undefined : next);
            args.onChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof Polarizer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A Madurai slot: its mark on the corner. */
export const Polarized: Story = {};

/** A slot with no polarity shows a plus. */
export const NoPolarity: Story = { args: { polarity: undefined } };

/** Open: every polarity Forma gives, and none, to its left. */
export const Open: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button'));
  },
};
