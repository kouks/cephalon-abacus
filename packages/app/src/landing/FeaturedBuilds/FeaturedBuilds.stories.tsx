import type { Meta, StoryObj } from '@storybook/react-vite';

import { FEATURED } from '@/testing/featured';
import { library } from '@/testing/library';

import { FEATURED_BUILDS } from '../featuredBuilds';
import { FeaturedBuilds } from './FeaturedBuilds';

const meta = {
  title: 'Landing/FeaturedBuilds',
  component: FeaturedBuilds,
  args: { builds: FEATURED, library },
  // A build's label is the player's own words: "Viral crit" is left as typed.
  parameters: { layout: 'fullscreen', damageMarks: false },
} satisfies Meta<typeof FeaturedBuilds>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Three made-up builds, as the board draws them, the last against a battle group. */
export const Three: Story = {};

/** The builds featured now, from `featured.json`. */
export const Featured: Story = { args: { builds: FEATURED_BUILDS } };
