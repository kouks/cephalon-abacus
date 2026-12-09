import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ImageDrop } from './ImageDrop';

const SHOT = new File(['png'], 'arsenal.png', { type: 'image/png' });

const paste = (files: readonly File[]) => {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: { files } });
  act(() => {
    document.body.dispatchEvent(event);
  });
  return event;
};

it('takes an image pasted anywhere on the page, and leaves a paste of text alone', () => {
  const handleImage = vi.fn();
  render(<ImageDrop title="Drop a screenshot of the arsenal" onImage={handleImage} />);
  expect(paste([SHOT]).defaultPrevented).toBe(true);
  expect(handleImage).toHaveBeenCalledWith(SHOT);
  expect(paste([]).defaultPrevented).toBe(false);
  expect(handleImage).toHaveBeenCalledOnce();
});

it('takes an image chosen from the files, with a button reached by Tab', async () => {
  const handleImage = vi.fn();
  const { container } = render(<ImageDrop title="Drop a screenshot" onImage={handleImage} />);
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose a file' }));
  const input = container.ownerDocument.querySelector<HTMLInputElement>('input[type=file]');
  if (input === null) throw new Error('FileTrigger renders a file input');
  await userEvent.upload(input, SHOT);
  expect(handleImage).toHaveBeenCalledWith(SHOT);
});

it('says why the last image could not be used', () => {
  render(
    <ImageDrop title="Drop a screenshot" onImage={vi.fn()} error="Couldn't find any mods in it" />,
  );
  expect(screen.getByRole('alert').textContent).toBe("Couldn't find any mods in it");
});
