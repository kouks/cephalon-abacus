import type { Meta, StoryObj } from '@storybook/react-vite';

import { GivesMark } from './GivesMark';

const meta = {
  title: 'Mods/GivesMark',
  component: GivesMark,
  args: { mark: 'damage', size: 24, strokeWidth: 1.75 },
} satisfies Meta<typeof GivesMark>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Damage, crit, speed and extra, as large as the hexagon holds one alone and as a heading's. */
export const All: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      {(['damage', 'crit', 'speed', 'extra'] as const).map((mark) => (
        <GivesMark key={mark} mark={mark} size={24} strokeWidth={1.75} />
      ))}
      {(['damage', 'crit', 'speed', 'extra'] as const).map((mark) => (
        <GivesMark key={mark} mark={mark} size={14} strokeWidth={2} />
      ))}
    </div>
  ),
};
