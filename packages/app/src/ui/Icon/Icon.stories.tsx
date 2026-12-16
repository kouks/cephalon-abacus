import type { Meta, StoryObj } from '@storybook/react-vite';

import { Icon } from './Icon';

const meta = {
  title: 'Controls/Icon',
  component: Icon,
  args: { name: 'search' },
  argTypes: {
    name: {
      control: 'select',
      options: [
        'archive',
        'arrowLeft',
        'arrowRight',
        'bin',
        'check',
        'chevronDown',
        'chevronLeft',
        'chevronRight',
        'close',
        'copy',
        'minus',
        'pencil',
        'plus',
        'restore',
        'search',
        'swap',
        'upload',
      ],
    },
  },
} satisfies Meta<typeof Icon>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Pick another in the controls. */
export const Search: Story = {};
