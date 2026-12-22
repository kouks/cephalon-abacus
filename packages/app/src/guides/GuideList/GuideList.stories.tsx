import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUIDES } from '../guides';
import { GuideList } from './GuideList';

const meta = {
  title: 'Guides/GuideList',
  component: GuideList,
  args: { id: 'guides', title: 'How Warframe damage works' },
  // Prose, as the boards set it: a blurb names Viral without its mark.
  parameters: { layout: 'fullscreen', damageMarks: false },
} satisfies Meta<typeof GuideList>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The landing page's row: every guide, under a rule. */
export const Row: Story = {};

/** Under a guide, the others. */
export const MoreGuides: Story = {
  args: { id: 'more', title: 'More guides', guides: GUIDES.slice(1) },
};

/** The guides' own page, `/guides`, its `h1` over them. */
export const Page: Story = { args: { title: 'Warframe damage guides', isPage: true } };
