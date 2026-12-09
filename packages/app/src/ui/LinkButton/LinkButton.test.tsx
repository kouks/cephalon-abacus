import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { LinkButton } from './LinkButton';

it('is a link, reached with Tab', async () => {
  render(<LinkButton href="#compare">Compare builds</LinkButton>);
  await userEvent.tab();
  const link = screen.getByRole('link', { name: 'Compare builds' });
  expect(document.activeElement).toBe(link);
  expect(link.getAttribute('href')).toBe('#compare');
});
