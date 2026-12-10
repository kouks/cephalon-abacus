import type { Meta, StoryObj } from '@storybook/react-vite';

import { StepColumns } from './StepColumns';

/** Some words in a column, with the room its real content brings. */
const words = (text: string) => <p style={{ margin: 0, padding: 20 }}>{text}</p>;

const meta = {
  title: 'Target/StepColumns',
  component: StepColumns,
  args: {
    columns: [
      { id: 'one', title: 'First', pick: 'Picked', content: words("The first column's choices.") },
      { id: 'two', title: 'Second', content: words('The second, open since the first is picked.') },
      { id: 'three', title: 'Third', content: words('Shut until the second is picked.') },
    ],
    aside: { title: 'Setup' },
  },
  // As tall as the target dialog's body, which it fills.
  render: (args) => (
    <div style={{ height: 480 }}>
      <StepColumns {...args} />
    </div>
  ),
} satisfies Meta<typeof StepColumns>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Two steps open, the first picked; the third and the aside still shut. TargetColumns walks real ones. */
export const TwoOpen: Story = {};

/** Every step picked, and the aside open: the target's setup. */
export const AllPicked: Story = {
  args: {
    columns: [
      { id: 'one', title: 'First', pick: 'Picked', content: words("The first column's choices.") },
      { id: 'two', title: 'Second', pick: 'Picked too', content: words('The second.') },
    ],
    aside: { title: 'Setup', content: <p style={{ margin: 0 }}>What the picks come to.</p> },
  },
};
