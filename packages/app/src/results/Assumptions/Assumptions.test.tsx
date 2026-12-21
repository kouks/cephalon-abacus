import { composeStories } from '@storybook/react-vite';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import * as stories from './Assumptions.stories';

const { OneOpen, AllConfirmed, None } = composeStories(stories);

it('puts an open assumption first, with the test that is to settle it', () => {
  render(<OneOpen />);
  const [first] = within(screen.getAllByRole('list')[0] ?? document.body).getAllByRole('listitem');
  expect(first?.textContent).toBe(
    'Half the explosions of shots aimed at a head take headshot damage bonuses.Open until T-102',
  );
});

it('reads as confirmed where every one is, and lists every one in its fold', async () => {
  render(<AllConfirmed />);
  const [assumed] = screen.getAllByRole('list');
  expect(within(assumed ?? document.body).queryByText(/^Open until/)).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'All 33 assumptions' }));
  expect(screen.getAllByText(/^Open until/)).toHaveLength(1);
  const link = screen.getAllByRole('link', { name: 'T-81' })[0];
  expect(link?.getAttribute('href')).toBe('https://github.com/kouks/cephalon-abacus/issues/113');
});

it('says when the numbers rest on none, and still folds every one away', () => {
  render(<None />);
  expect(screen.getByText('These numbers rest on no rule the wiki leaves open.')).toBeDefined();
  expect(screen.queryAllByRole('listitem')).toEqual([]);
});
