import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Notices } from './Notices';

it('lists the build’s problems, then what is left out, each once', () => {
  render(
    <Notices
      warnings={[
        { code: 'leftOut', attackId: 'normal', what: 'spoolUp' },
        { code: 'rankAboveMax', moduleId: 'serration', rank: 12, max: 10 },
        { code: 'rankAboveMax', moduleId: 'serration', rank: 12, max: 10 },
      ]}
      nameOf={(id) => ({ serration: 'Serration', normal: 'Auto' })[id] ?? id}
    />,
  );
  const [problems, leftOut] = screen.getAllByRole('list');
  expect(problems?.textContent).toContain(
    'Serration is at rank 12, above its most, 10; it counts at 10.',
  );
  expect(problems?.querySelectorAll('li')).toHaveLength(1);
  expect(leftOut?.textContent).toContain('Auto is counted fully spooled up, from its first shot.');
});

it('says when there is nothing to warn of', () => {
  render(<Notices warnings={[]} />);
  expect(screen.getByText('Nothing to warn of: the build works as written.')).toBeDefined();
});
