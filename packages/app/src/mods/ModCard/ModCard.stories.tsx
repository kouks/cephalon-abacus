import type { Meta, StoryObj } from '@storybook/react-vite';

import { moduleOf } from '@/testing/library';
import { felarxRiven } from '@/testing/riven';

import { ModCard } from './ModCard';

const meta = {
  title: 'Mods/ModCard',
  component: ModCard,
  args: { mod: moduleOf('serration') },
} satisfies Meta<typeof ModCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Each material the library has, at max rank. */
export const Materials: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {[
        'point-strike',
        'serration',
        'vital-sense',
        'primed-cryo-rounds',
        'galvanized-chamber',
        'amalgam-serration',
      ].map((id) => (
        <ModCard key={id} mod={moduleOf(id)} />
      ))}
      <ModCard mod={felarxRiven} />
    </div>
  ),
};

export const BelowMaxRank: Story = { args: { rank: 3 } };

/** In a slot of its polarity: half the drain, with an arrow as well as the colour. */
export const MatchedSlot: Story = { args: { drain: 7, fit: 'matched' } };

export const OtherPolarity: Story = { args: { drain: 18, fit: 'mismatched' } };

export const WithGain: Story = { args: { gain: '+12.4%' } };

/** Its build's gains being fought again: the pill fades out and in, or is dimmed where motion is reduced. */
export const GainPending: Story = { args: { gain: '+12.4%', isGainPending: true } };

/** New to a build whose gains are being fought: "…" until its gain is in. */
export const GainComing: Story = { args: { isGainPending: true } };

export const SetPiece: Story = {
  args: { mod: moduleOf('vigilante-supplies'), set: { equipped: 2, pieces: 6 }, gain: '±0%' },
};

/** Sacrificial Pressure alone, then with Sacrificial Steel: the set makes its numbers 25% higher. */
export const SetBoost: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <ModCard
        mod={moduleOf('sacrificial-pressure')}
        set={{ equipped: 1, pieces: 2, boost: 0.25 }}
      />
      <ModCard
        mod={moduleOf('sacrificial-pressure')}
        set={{ equipped: 2, pieces: 2, boost: 0.25 }}
      />
    </div>
  ),
};

/** An arcane has no drain. */
export const Arcane: Story = { args: { mod: moduleOf('primary-merciless') } };

/** A long description, a size down, and a name of one long word, which breaks rather than push its drain off. */
export const LongText: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <ModCard mod={moduleOf('galvanized-savvy')} />
      <ModCard mod={moduleOf('counterbalance')} />
    </div>
  ),
};

/** Collapsed as the game lists mods, whole on hover or focus, leaning toward the mouse. */
export const Collapsible: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 200px)', gap: 12, padding: 64 }}>
      <ModCard mod={moduleOf('galvanized-savvy')} gain="+12.4%" isCollapsible />
      <ModCard mod={moduleOf('serration')} gain="+165%" isCollapsible />
      <ModCard mod={moduleOf('point-strike')} isCollapsible />
    </div>
  ),
};
