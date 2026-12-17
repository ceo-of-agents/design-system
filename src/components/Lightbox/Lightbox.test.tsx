import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { Lightbox } from './Lightbox';

const images = [
  { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'plan.png' },
  { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'chart.png' },
  { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'notes.png' },
];
const labels = {
  getLabel: (n: number, count: number) => `Image ${n} of ${count}`,
  previousLabel: 'Previous image',
  nextLabel: 'Next image',
  closeLabel: 'Close',
};

function Host({ start = 0, onClose }: { start?: number; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(start);
  return (
    <div data-testid="app">
      <button type="button" onClick={() => setOpen(true)}>
        plan.png thumbnail
      </button>
      <Lightbox
        open={open}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        images={images}
        index={index}
        onIndexChange={setIndex}
        {...labels}
      />
    </div>
  );
}
const dialog = () => screen.queryByRole('dialog');
const openIt = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'plan.png thumbnail' }));

describe('Lightbox', () => {
  it('is a modal dialog labelled "Image n of count" showing the image and a counter', async () => {
    const user = userEvent.setup();
    render(<Host />);
    expect(dialog()).not.toBeInTheDocument();
    await openIt(user);
    expect(dialog()).toHaveAttribute('aria-modal', 'true');
    expect(dialog()).toHaveAccessibleName('Image 1 of 3');
    expect(screen.getByRole('img', { name: 'plan.png' })).toBeInTheDocument();
    expect(document.querySelector('.ds-lightbox__counter')).toHaveClass('ds-chip');
    expect(document.querySelector('.ds-lightbox__counter')).toHaveTextContent('1 / 3');
  });

  it('uses overlay Icon buttons for close, previous and next', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openIt(user);
    for (const name of ['Close', 'Previous image', 'Next image']) {
      expect(screen.getByRole('button', { name })).toHaveClass('ds-icon-button--overlay');
    }
  });

  it('moves with the buttons and Left and Right, and announces politely', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openIt(user);
    const live = dialog()!.querySelector('[aria-live="polite"]')!;
    expect(live).toHaveTextContent('Image 1 of 3');
    await user.click(screen.getByRole('button', { name: 'Next image' }));
    expect(dialog()).toHaveAccessibleName('Image 2 of 3');
    expect(live).toHaveTextContent('Image 2 of 3');
    await user.keyboard('{ArrowRight}');
    expect(dialog()).toHaveAccessibleName('Image 3 of 3');
    await user.keyboard('{ArrowRight}');
    expect(dialog()).toHaveAccessibleName('Image 3 of 3');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('img', { name: 'chart.png' })).toBeInTheDocument();
  });

  it('disables Previous on the first image and Next on the last, and hands focus on', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openIt(user);
    expect(screen.getByRole('button', { name: 'Previous image' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next image' }));
    await user.click(screen.getByRole('button', { name: 'Next image' }));
    expect(screen.getByRole('button', { name: 'Next image' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous image' })).toHaveFocus();
  });

  it('focuses Close first and traps Tab', async () => {
    const user = userEvent.setup();
    render(<Host start={1} />);
    await openIt(user);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Next image' })).toHaveFocus();
  });

  it('closes on Escape, the close button and a scrim click, never on the image, and returns focus to the thumbnail', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Host onClose={onClose} />);
    await openIt(user);
    await user.click(screen.getByRole('img', { name: 'plan.png' }));
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'plan.png thumbnail' })).toHaveFocus();
    await openIt(user);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    await openIt(user);
    await user.click(dialog()!);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('makes the page inert while open', async () => {
    const user = userEvent.setup();
    const { container } = render(<Host />);
    await openIt(user);
    expect(container).toHaveAttribute('inert');
  });

  it('draws in place with inline', () => {
    render(<Lightbox inline open onClose={() => undefined} images={images} index={1} onIndexChange={() => undefined} {...labels} />);
    expect(dialog()).toHaveClass('ds-scrim--inline');
    expect(dialog()).not.toHaveAttribute('aria-modal');
  });

  it('has no detectable accessibility violations', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openIt(user);
    await expectNoA11yViolations(dialog()!);
  });
});
