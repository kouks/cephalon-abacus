import type { Meta, StoryObj } from '@storybook/react-vite';

import { TutorialOffer } from './TutorialOffer';

const meta = {
  title: 'Tutorial/TutorialOffer',
  component: TutorialOffer,
  args: { onStart: () => undefined, onNotNow: () => undefined },
} satisfies Meta<typeof TutorialOffer>;

export default meta;

/** Over the build screen, on a first visit. */
export const Default: StoryObj<typeof meta> = {};
