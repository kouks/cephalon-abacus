import type { Meta, StoryObj } from '@storybook/react-vite';

import { Footer } from './Footer';

const meta = { title: 'Shell/Footer', component: Footer } satisfies Meta<typeof Footer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The credits line `NOTICE.md` gives, on every screen. */
export const Credits: Story = {};

/** On the build screen, which has a tutorial. */
export const WithTutorial: Story = { args: { onTutorial: () => undefined } };
