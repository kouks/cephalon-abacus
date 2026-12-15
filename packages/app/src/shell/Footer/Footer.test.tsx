import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Footer } from './Footer';

it('shows the app’s version, linking the changelog, and the engine’s (ABA-460)', () => {
  render(<Footer />);
  const version = screen.getByRole('link', { name: /^Version / });
  expect(version.textContent).toMatch(/^Version \d+\.\d+\.\d+(\+\w{1,7})?$/);
  expect(version.getAttribute('href')).toMatch(/\/CHANGELOG\.md$/);
  expect(screen.getByRole('contentinfo').textContent).toMatch(/· Engine \d+\.\d+\.\d+ ·/);
});
