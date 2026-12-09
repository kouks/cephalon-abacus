import type { Meta, StoryObj } from '@storybook/react-vite';

import { sentenceOf } from '@/format/warnings';
import { libraryNameOf, shotWith } from '@/testing/breakdowns';
import { felarx } from '@/testing/fight';

import { ShotBreakdown } from './ShotBreakdown';

const { fight } = felarx;
const first = shotWith(fight, () => true);
const withDots = shotWith(fight, ({ dots }) => dots.length > 0);
const buffed = shotWith(fight, ({ switches = [] }) => switches.some(({ stacks }) => stacks > 0));

const meta = {
  title: 'Breakdown/ShotBreakdown',
  component: ShotBreakdown,
  args: {
    title: first.title,
    pellets: first.pellets ?? [],
    nameOf: libraryNameOf,
    warnings: fight.warnings.map((warning) => sentenceOf(warning, libraryNameOf)),
  },
} satisfies Meta<typeof ShotBreakdown>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's first traced shot at a level 70 Heavy Gunner, from `simulate`. */
export const FirstShot: Story = {};

/** A shot whose pellets proc Slash, with the Bleed each starts. */
export const WithDots: Story = { args: { title: withDots.title, pellets: withDots.pellets ?? [] } };

/** A shot once Galvanized stacks are up. */
export const Buffed: Story = { args: { title: buffed.title, pellets: buffed.pellets ?? [] } };
