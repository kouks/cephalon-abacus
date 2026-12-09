import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { SearchField } from './SearchField';

it('takes typing, and Escape clears it', async () => {
  const handleChange = vi.fn();
  render(<SearchField label="Search mods" onChange={handleChange} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Search mods' }));
  await userEvent.keyboard('serration');
  expect(handleChange).toHaveBeenLastCalledWith('serration');
  await userEvent.keyboard('{Escape}');
  expect(handleChange).toHaveBeenLastCalledWith('');
});
