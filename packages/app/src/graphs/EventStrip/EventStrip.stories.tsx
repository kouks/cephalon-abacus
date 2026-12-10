import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { eventsOf } from '@/sample/events';
import { felarx } from '@/testing/fight';

import type { EventKind } from '../events';
import { EventStrip } from './EventStrip';

const meta = {
  title: 'Graphs/EventStrip',
  component: EventStrip,
  args: {
    events: eventsOf(felarx.fight),
    end: felarx.fight.lasted,
    shown: ['reload', 'incarnon', 'death'],
    onToggle: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [shown, setShown] = useState<readonly EventKind[]>(args.shown);
      return (
        <EventStrip
          {...args}
          shown={shown}
          onToggle={(kind, isShown) => {
            setShown(isShown ? [...shown, kind] : shown.filter((other) => other !== kind));
            args.onToggle(kind, isShown);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof EventStrip>;

export default meta;

/** Felarx's reloads, its swap to the form, kills elsewhere (off) and the enemy's death. */
export const Felarx: StoryObj<typeof meta> = {};
