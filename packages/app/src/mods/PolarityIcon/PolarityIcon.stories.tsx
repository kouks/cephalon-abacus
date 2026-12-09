import type { Meta, StoryObj } from '@storybook/react-vite';

import { PolarityIcon } from './PolarityIcon';

const meta = {
  title: 'Mods/PolarityIcon',
  component: PolarityIcon,
  args: { polarity: 'madurai' },
} satisfies Meta<typeof PolarityIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every polarity, at the size of the text around it. */
export const All: Story = {
  render: () => (
    <span style={{ display: 'flex', gap: 16, fontSize: 32 }}>
      {(
        [
          'madurai',
          'vazarin',
          'naramon',
          'zenurik',
          'unairu',
          'penjaga',
          'umbra',
          'universal',
        ] as const
      ).map((polarity) => (
        <PolarityIcon key={polarity} polarity={polarity} />
      ))}
    </span>
  ),
};
