import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';
import { band } from '@/ui/Band.css';

import { DEFAULT_BUILDS } from '../builds';
import { WarframeSection } from './WarframeSection';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

const meta = {
  title: 'Shell/WarframeSection',
  component: WarframeSection,
  // A part of the weapon's band, under its mod slots.
  decorators: [
    (Story) => (
      <div className={band}>
        <Story />
      </div>
    ),
  ],
  args: {
    library,
    build: felarx,
    gains: new Map([['arcane-arachne', '+25%']]),
    onChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [build, setBuild] = useState(args.build);
      return (
        <WarframeSection
          {...args}
          build={build}
          onChange={(next) => {
            setBuild(next);
            args.onChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof WarframeSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing on yet: an aura and two arcanes to pick. */
export const Empty: Story = {};

/** Corrosive Projection and Arcane Arachne, each card with its rank, and Arachne's gain. */
export const Equipped: Story = {
  args: {
    build: {
      ...felarx,
      warframe: {
        aura: { moduleId: 'corrosive-projection', rank: 5 },
        arcane1: { moduleId: 'arcane-arachne', rank: 5 },
      },
    },
  },
};
