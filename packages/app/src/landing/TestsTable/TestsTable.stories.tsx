import type { Meta, StoryObj } from '@storybook/react-vite';

import inGameTests from '../inGameTests.json';
import { TestsTable } from './TestsTable';

const meta = {
  title: 'Landing/TestsTable',
  component: TestsTable,
  args: inGameTests,
} satisfies Meta<typeof TestsTable>;

export default meta;

/** The five tests the landing page shows, each reading beside the engine’s, as the golden tests give them. */
export const Default: StoryObj<typeof meta> = {};
