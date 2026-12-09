import type { Meta, StoryObj } from '@storybook/react-vite';

import { Footer } from './Footer';

const meta = { title: 'Shell/Footer', component: Footer } satisfies Meta<typeof Footer>;

export default meta;

/** The credits line `NOTICE.md` gives, on every screen. */
export const Credits: StoryObj<typeof meta> = {};
