import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import { CustomEnemyForm } from './CustomEnemyForm';

const meta = {
  title: 'Target/CustomEnemyForm',
  component: CustomEnemyForm,
  args: { library, gameVersion: '44.1.4.1', onSave: fn() },
} satisfies Meta<typeof CustomEnemyForm>;

export default meta;

/** A new enemy: Save says it needs a name until it has one. */
export const New: StoryObj<typeof meta> = {};
