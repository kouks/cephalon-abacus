import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { evaluateNow } from '@/engine/evaluateNow';
import { gainsOf as burstsWithout } from '@/engine/handleRequest';
import { engineNow } from '@/testing/engine';
import { library } from '@/testing/library';

import { answersTo } from '../answers';
import { type Build, DEFAULT_BUILDS, withSlots } from '../builds';
import { scenarioOf } from '../sharedWrites';
import { WeaponSection } from './WeaponSection';

const felarx = withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
  0: { moduleId: 'primed-point-blank', rank: 10 },
  1: { moduleId: 'primed-ravage', rank: 10 },
  2: { moduleId: 'critical-deceleration', rank: 5 },
  3: { moduleId: 'galvanized-hell', rank: 10 },
  arcane: { moduleId: 'primary-merciless', rank: 5 },
});

/** The section as the screen gives it: the engine's stats and gains, on the main thread. */
const Live = ({ start, isStale }: { readonly start: Build; readonly isStale?: boolean }) => {
  const [build, setBuild] = useState(start);
  const scenario = {
    ...scenarioOf(DEFAULT_BUILDS.shared, build.build, library),
    mode: 'expected' as const,
  };
  const result = evaluateNow(scenario, library);
  const { gains } = answersTo(scenario, {
    evaluated: { scenario, reply: { status: 'evaluated', result } },
    gained: { scenario, reply: burstsWithout(scenario, library) },
    fought: undefined,
  });
  return (
    <WeaponSection
      library={library}
      engine={engineNow}
      build={build}
      buildName="A · Felarx"
      attacks={result.byAttack}
      gains={gains}
      onChange={setBuild}
      rivens={{ onOpenChange: fn() }}
      {...(isStale === true && { isStale })}
    />
  );
};

const meta = {
  title: 'Shell/WeaponSection',
  component: Live,
  args: { start: felarx },
} satisfies Meta<typeof Live>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx with four mods and an arcane, each with what it adds to burst DPS. */
export const Modded: Story = {};

/** A bare Felarx: every slot empty, the picker filling the first. */
export const Bare: Story = { args: { start: must(DEFAULT_BUILDS.builds[0], 'A default build') } };

/** Slot 7 pressed: the picker open on it, and the slot marked as the one the next pick fills. */
export const NextSlot: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Add mod, Slot 7, empty/ }));
  },
};

const bare = must(DEFAULT_BUILDS.builds[0], 'A default build');

/** Gram Prime with Cleaving Whirlwind in its slot: the Melee button, and 10 more capacity. */
export const Melee: Story = {
  args: {
    start: {
      ...bare,
      name: 'Gram Prime',
      build: {
        ...bare.build,
        weaponId: 'gram-prime',
        stance: { id: 'cleaving-whirlwind', combo: 'forward' },
        heavyAt: 12,
      },
    },
  },
};

/** Its stats being worked out again: the card's tag on the Firing mode label's line. */
export const Updating: Story = { args: { isStale: true } };
