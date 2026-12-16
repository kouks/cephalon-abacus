import type { Meta, StoryObj } from '@storybook/react-vite';

import { FEATURED } from '@/testing/featured';

import { FEATURED_BUILDS } from '../featuredBuilds';
import { FeaturedBuilds } from './FeaturedBuilds';

const meta = {
  title: 'Landing/FeaturedBuilds',
  component: FeaturedBuilds,
  args: { builds: FEATURED },
  // A build's label is the player's own words: "Viral crit" is left as typed.
  parameters: { layout: 'fullscreen', damageMarks: false },
} satisfies Meta<typeof FeaturedBuilds>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Three made-up builds, as the board draws them. */
export const Three: Story = {};

/** The builds featured now, from `featured.json`. */
export const Featured: Story = { args: { builds: FEATURED_BUILDS } };
