import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { Lightbox } from './Lightbox';
import type { LightboxImage, LightboxProps } from './Lightbox';

const src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const images: LightboxImage[] = [
  { src, alt: 'orders.svg', name: '1. Orders', description: 'From 120 to 310', width: 960, height: 600, scalable: true },
  { src, alt: 'mark.svg', name: '2. Mark', backing: 'light', width: 400, height: 400, scalable: true },
  { src, alt: 'dot.png', name: '3. Dot', width: 32, height: 32 },
];
const labels = {
  getLabel: (n: number, count: number) => `${images[n - 1]?.name}, ${n} of ${count}`,
  previousLabel: 'Previous image',
  nextLabel: 'Next image',
  closeLabel: 'Close',
  zoom: { inLabel: 'Zoom in', fitLabel: 'Fit to window' },
  backing: { lightLabel: 'Show on light', darkLabel: 'Show on dark' },
};

function Host({ items = images, start = 0, ...props }: Partial<LightboxProps> & { items?: LightboxImage[]; start?: number }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(start);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        opener
      </button>
      <Lightbox {...labels} {...props} open={open} onClose={() => setOpen(false)} images={items} index={index} onIndexChange={setIndex} />
    </>
  );
}

const dialog = () => screen.getByRole('dialog');
const button = (name: string) => screen.getByRole('button', { name });
const view = () => document.querySelector<HTMLElement>('.ds-lightbox__view')!;
const picture = () => document.querySelector<HTMLElement>('.ds-lightbox__picture')!;
const image = () => document.querySelector<HTMLImageElement>('.ds-lightbox__image')!;
async function open(props: Parameters<typeof Host>[0] = {}) {
  const user = userEvent.setup();
  render(<Host {...props} />);
  await user.click(button('opener'));
  return user;
}

/** jsdom has no layout: give the free space a size. */
function mockSpace(width = 800, height = 500) {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(width);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height);
}

afterEach(() => vi.restoreAllMocks());

describe('Lightbox with its optional parts', () => {
  it('names the image in a chip, keeps the image silent and describes the dialog', async () => {
    await open();
    expect(dialog()).toHaveAccessibleName('1. Orders, 1 of 3');
    expect(dialog()).toHaveAccessibleDescription('From 120 to 310');
    expect(document.querySelector('.ds-lightbox__name')).toHaveTextContent('1. Orders');
    expect(image()).toHaveAttribute('alt', '');
    expect(button('Close')).toHaveFocus();
  });

  it('has no plate and no description without one', async () => {
    await open({ start: 1 });
    expect(dialog()).not.toHaveAttribute('aria-describedby');
    expect(document.querySelector('.ds-lightbox__plate')).toBeNull();
  });

  it('with one image has no previous, next or counter', async () => {
    await open({ items: [images[0]!] });
    expect(screen.queryByRole('button', { name: /image/ })).not.toBeInTheDocument();
    expect(document.querySelector('.ds-lightbox__counter')).toBeNull();
  });

  it('orders zoom, backing, actions and Close', async () => {
    await open({ start: 1, actions: [{ id: 'save', label: 'Save a copy', icon: 'download', onClick: () => undefined }] });
    const names = Array.from(document.querySelectorAll('.ds-lightbox__actions button'), (b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Zoom in', 'Show on dark', 'Save a copy', 'Close']);
  });

  it('runs an action, and ignores a disabled one that stays focusable with its reason', async () => {
    const save = vi.fn();
    const reveal = vi.fn();
    const user = await open({
      actions: [
        { id: 'save', label: 'Save a copy', icon: 'download', onClick: save },
        { id: 'reveal', label: 'Show in folder', icon: 'folder-open', onClick: reveal, disabled: true, disabledReason: 'The file was moved' },
      ],
    });
    await user.click(button('Save a copy'));
    expect(save).toHaveBeenCalledTimes(1);
    const off = button('Show in folder');
    expect(off).toHaveAttribute('aria-disabled', 'true');
    expect(off).not.toBeDisabled();
    expect(off).toHaveAccessibleDescription('The file was moved');
    await user.click(off);
    off.focus();
    await user.keyboard('{Enter}');
    expect(reveal).not.toHaveBeenCalled();
    expect(off).toHaveFocus();
    expect(dialog()).toBeInTheDocument();
  });

  it('zooms with the button and with a press on the picture, and never closes on it', async () => {
    mockSpace();
    const user = await open();
    expect(image().style.width).toBe('800px');
    expect(image().style.height).toBe('500px');
    await user.click(button('Zoom in'));
    expect(image().style.width).toBe('1600px');
    expect(screen.getByRole('group', { name: '1. Orders' })).toHaveAttribute('tabindex', '0');
    await user.click(button('Fit to window'));
    expect(image().style.width).toBe('800px');
    await user.click(picture());
    expect(image().style.width).toBe('1600px');
    await user.click(picture());
    expect(image().style.width).toBe('800px');
    expect(dialog()).toBeInTheDocument();
  });

  it('greys the zoom of a small bitmap and ignores it, keeping focus', async () => {
    mockSpace();
    const user = await open({ start: 2 });
    const zoom = button('Zoom in');
    expect(zoom).toHaveAttribute('aria-disabled', 'true');
    await user.click(zoom);
    expect(zoom).toHaveFocus();
    expect(image().style.width).toBe('32px');
  });

  it('takes the backing inset from the free space', async () => {
    mockSpace();
    await open({ start: 1 });
    expect(image().style.height).toBe(`${500 - 24}px`);
  });

  it('reads the natural size from the image when it is not given', async () => {
    mockSpace();
    await open({ items: [{ src, alt: 'a', name: 'A' }] });
    expect(picture()).toHaveClass('ds-lightbox__picture--unmeasured');
    Object.defineProperty(image(), 'naturalWidth', { value: 1600 });
    Object.defineProperty(image(), 'naturalHeight', { value: 1000 });
    fireEvent.load(image());
    expect(image().style.width).toBe('800px');
  });

  it('falls back to CSS limits before there is a layout', async () => {
    await open();
    expect(picture()).toHaveClass('ds-lightbox__picture--unmeasured');
    expect(image().getAttribute('style')).toBeNull();
    expect(button('Zoom in')).toHaveAttribute('aria-disabled', 'true');
  });

  it('when zoomed, arrows scroll and do not change image; the buttons do, and reset the zoom', async () => {
    mockSpace();
    const user = await open();
    await user.click(button('Zoom in'));
    const start = view().scrollLeft;
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(dialog()).toHaveAccessibleName('1. Orders, 1 of 3');
    expect(view().scrollLeft).toBe(start + 56);
    expect(view().scrollTop).toBeGreaterThan(0);
    await user.click(button('Next image'));
    expect(dialog()).toHaveAccessibleName('2. Mark, 2 of 3');
    expect(view()).not.toHaveClass('is-zoomed');
    await user.keyboard('{ArrowLeft}');
    expect(dialog()).toHaveAccessibleName('1. Orders, 1 of 3');
    expect(view()).not.toHaveClass('is-zoomed');
  });

  it('switches the backing per image until it closes', async () => {
    const two = [images[1]!, { ...images[1]!, name: '3. Other' }];
    const user = await open({ items: two });
    await user.click(button('Show on dark'));
    expect(picture()).toHaveClass('ds-lightbox__picture--dark');
    await user.click(button('Next image'));
    expect(picture()).toHaveClass('ds-lightbox__picture--light');
    await user.click(button('Previous image'));
    expect(picture()).toHaveClass('ds-lightbox__picture--dark');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(button('opener'));
    expect(picture()).toHaveClass('ds-lightbox__picture--light');
  });

  it('changes nothing on screen while it fades out', async () => {
    mockSpace();
    const user = await open({ start: 1 });
    await user.click(button('Zoom in'));
    await user.click(button('Show on dark'));
    const width = image().style.width;
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    expect(document.querySelector('.ds-lightbox')).toHaveClass('is-leaving');
    expect(view()).toHaveClass('is-zoomed');
    expect(picture()).toHaveClass('is-zoomed', 'ds-lightbox__picture--dark');
    expect(image().style.width).toBe(width);
  });

  it.each(['during the exit', 'after the full close'])('starts fitted on its own backing when reopened %s', async (when) => {
    mockSpace();
    const user = await open({ start: 1 });
    const width = image().style.width;
    await user.click(button('Zoom in'));
    await user.click(button('Show on dark'));
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    if (when === 'after the full close') await waitFor(() => expect(document.querySelector('.ds-lightbox')).toBeNull());
    else expect(document.querySelector('.ds-lightbox')).toHaveClass('is-leaving');
    fireEvent.click(screen.getByText('opener'));
    expect(document.querySelector('.ds-lightbox')).not.toHaveClass('is-leaving');
    expect(picture()).not.toHaveClass('is-zoomed');
    expect(picture()).toHaveClass('ds-lightbox__picture--light');
    expect(image().style.width).toBe(width);
  });

  it('has no switch for an opaque image', async () => {
    await open();
    expect(screen.queryByRole('button', { name: /Show on/ })).not.toBeInTheDocument();
  });

  it('keeps focus inside when the focused switch goes away', async () => {
    const user = await open({ start: 1 });
    button('Show on dark').focus();
    await user.keyboard('{ArrowRight}');
    expect(button('Previous image')).toHaveFocus();
  });

  it('closes on empty space and returns focus to the opener', async () => {
    const user = await open();
    await user.click(document.querySelector<HTMLElement>('.ds-lightbox__description')!);
    await user.click(document.querySelector<HTMLElement>('.ds-lightbox__name')!);
    expect(dialog()).toBeInTheDocument();
    await act(async () => user.click(view()));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button('opener')).toHaveFocus();
  });

  it('is rich with actions alone, and keeps the image name as alt', async () => {
    await open({ items: [{ src, alt: 'plan.png' }], zoom: undefined, backing: undefined, actions: [] });
    expect(dialog()).toHaveClass('ds-lightbox--rich');
    expect(screen.getByRole('img', { name: 'plan.png' })).toBeInTheDocument();
  });

  it('has no detectable accessibility violations, fitted and zoomed', async () => {
    mockSpace();
    const user = await open();
    await expectNoA11yViolations(dialog());
    await user.click(button('Zoom in'));
    await expectNoA11yViolations(dialog());
  });
});

describe('Lightbox without its optional parts', () => {
  it('draws exactly the plain elements', () => {
    render(
      <Lightbox
        inline
        open
        onClose={() => undefined}
        images={[{ src, alt: 'plan.png', width: 10, height: 10, backing: 'light', scalable: true }, { src, alt: 'b.png' }]}
        index={0}
        onIndexChange={() => undefined}
        getLabel={(n, count) => `Image ${n} of ${count}`}
        previousLabel="Previous image"
        nextLabel="Next image"
        closeLabel="Close"
      />,
    );
    const button = (label: string, side: string, icon: string, disabled = '') =>
      `<button${disabled} type="button" aria-label="${label}" class="ds-icon-button ds-pressable ds-icon-button--overlay ds-icon-button--md ds-lightbox__${side}">${icon}</button>`;
    const icons = Array.from(document.querySelectorAll('[role="dialog"] svg'), (svg) => svg.outerHTML);
    expect(screen.getByRole('dialog').outerHTML).toBe(
      '<div role="dialog" aria-label="Image 1 of 2" tabindex="-1" class="ds-scrim ds-lightbox ds-scrim--inline">' +
        `<img class="ds-lightbox__image" src="${src}" alt="plan.png">` +
        button('Close', 'close', icons[0]!) +
        button('Previous image', 'previous', icons[1]!, ' disabled=""') +
        button('Next image', 'next', icons[2]!) +
        '<span class="ds-chip ds-chip--neutral ds-lightbox__counter">1 / 2</span>' +
        '<span class="ds-visually-hidden" aria-live="polite">Image 1 of 2</span>' +
        '</div>',
    );
  });
});
