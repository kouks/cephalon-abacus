import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { showToast, type ToastContent } from '../toasts';
import { Toasts } from './Toasts';

const MESSAGES: readonly ToastContent[] = [
  { title: 'Build saved', tone: 'success' },
  { title: 'Link copied', description: 'Anyone with it sees this build as it is now.' },
  { title: 'Riven added', description: 'Soma Critatis is in the mod list.', tone: 'success' },
  {
    title: "Couldn't read the screenshot",
    description: 'Take one of the whole arsenal, with the mods showing.',
    tone: 'error',
  },
];

const meta = {
  title: 'Feedback/Toasts',
  component: Toasts,
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {MESSAGES.map((message) => (
        <Button key={message.title} onPress={() => showToast(message)}>
          Show “{message.title}”
        </Button>
      ))}
      <Toasts />
    </div>
  ),
} satisfies Meta<typeof Toasts>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Press a button: errors stay until dismissed, the rest go after 6 s. */
export const Default: Story = {};

export const Shown: Story = {
  play: () => {
    for (const message of MESSAGES) showToast(message);
  },
};
