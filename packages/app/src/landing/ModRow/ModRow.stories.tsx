import type { Meta, StoryObj } from '@storybook/react-vite';

import { SHOWCASE_MODS } from '@/landing/showcase';
import { moduleOf } from '@/testing/library';

import { ModRow } from './ModRow';

const meta = {
  title: 'Landing/ModRow',
  component: ModRow,
  args: { mods: SHOWCASE_MODS.map(moduleOf) },
} satisfies Meta<typeof ModRow>;

export default meta;

/** The landing page's build: Strun Prime's five mods. */
export const Default: StoryObj<typeof meta> = {};
