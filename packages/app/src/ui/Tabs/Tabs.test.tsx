import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Tabs } from './Tabs';

const TABS = [
  { id: 'a', label: 'Soma Prime', content: 'Build A' },
  { id: 'b', label: 'Hek', content: 'Build B' },
];

it('moves between tabs with the arrow keys, showing each one’s panel', async () => {
  render(<Tabs label="Builds" tabs={TABS} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Soma Prime' }));
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'Hek' }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('tabpanel').textContent).toBe('Build B');
});
