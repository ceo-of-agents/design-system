import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { Lightbox } from '../Lightbox/Lightbox';
import { PictureGroup } from './PictureGroup';
import { PictureTile } from './PictureTile';
import { groupLabels, numbered, sample } from './picture-story-kit';

const openButton = () => screen.getByRole('button', { name: 'Open Orders by month' });
const action = { label: 'Ask again', onClick: () => undefined };

describe('PictureTile', () => {
  it('is one button, named and described, with a silent image and a name read once', () => {
    render(<PictureTile {...sample()} />);
    expect(openButton()).toHaveAccessibleDescription('Orders by month, from 120 in July to 310 in December');
    expect(document.querySelector('img')).toHaveAttribute('alt', '');
    const slot = document.querySelector('.ds-picture__name-slot')!;
    expect(slot).toHaveAttribute('aria-hidden', 'true');
    expect(slot.querySelector('button, a, [tabindex]')).toBeNull();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('has no description without one', () => {
    render(<PictureTile {...sample({ description: undefined })} />);
    expect(openButton()).not.toHaveAttribute('aria-describedby');
  });

  it('opens with a click, Enter and Space, and has two tab stops', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<PictureTile {...sample({ onOpen })} />);
    await user.tab();
    expect(openButton()).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    await user.click(openButton());
    expect(onOpen).toHaveBeenCalledTimes(3);
    openButton().focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'More actions for Orders by month' })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('without onOpen is not a button, and the image carries the description or the name', () => {
    const { rerender } = render(<PictureTile {...sample({ onOpen: undefined, menuItems: undefined })} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAccessibleName('Orders by month, from 120 in July to 310 in December');
    expect(document.querySelector('.ds-picture__name-slot')).not.toHaveAttribute('aria-hidden');
    rerender(<PictureTile {...sample({ onOpen: undefined, description: undefined })} />);
    expect(screen.getByRole('img')).toHaveAccessibleName('Orders by month');
    expect(document.querySelector('.ds-picture__name-slot')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the more button only with items, and its menu keeps a disabled item with its reason', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PictureTile {...sample({ menuItems: [] })} />);
    expect(screen.queryByRole('button', { name: /More actions/ })).not.toBeInTheDocument();
    rerender(<PictureTile {...sample({ menuItems: [{ id: 'r', label: 'Show in folder', disabled: true, description: 'The file was moved' }] })} />);
    await user.click(screen.getByRole('button', { name: /More actions/ }));
    expect(screen.getByRole('menuitem', { name: 'Show in folder' })).toHaveAccessibleDescription('The file was moved');
  });

  it('being made: the name and the note, no button, nothing announced', () => {
    render(<PictureTile {...sample({ status: 'making', makingLabel: 'Being made…' })} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Being made…')).toBeInTheDocument();
    expect(screen.getByText('Orders by month').closest('[aria-hidden]')).toBeNull();
    expect(document.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
    expect(document.querySelector('.ds-skeleton')).toBeInTheDocument();
  });

  it('loading: a named busy skeleton and no action', () => {
    render(<PictureTile {...sample({ status: 'loading', loadingLabel: 'Loading Orders by month' })} />);
    expect(screen.getByRole('group', { name: 'Loading Orders by month' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('beside the chat: the side panel mark, and the one open there is current and ringed', () => {
    const { rerender, container } = render(<PictureTile {...sample()} />);
    const mark = () => container.querySelector('.ds-picture__mark')!.innerHTML;
    const full = mark();
    expect(openButton()).not.toHaveAttribute('aria-current');
    rerender(<PictureTile {...sample({ opensBeside: true, shownBeside: true })} />);
    expect(mark()).not.toBe(full);
    expect(openButton()).toHaveAttribute('aria-current', 'true');
    expect(container.querySelector('.ds-picture')).toHaveClass('ds-picture--shown');
  });

  it('problem: plain text, the one action and the menu', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<PictureTile {...sample({ status: 'problem', problem: { text: 'Not found.', action: { label: 'Ask again', onClick } } })} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Open/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Ask again' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('draws a backing only when given', () => {
    const { rerender } = render(<PictureTile {...sample()} />);
    expect(openButton().className).toBe('ds-picture__stage');
    rerender(<PictureTile {...sample({ backing: 'light' })} />);
    expect(openButton()).toHaveClass('ds-picture__stage--light');
  });

  it('keeps the room of a backing while it waits, with its colour only when ready', () => {
    for (const status of ['loading', 'making', 'ready', 'problem'] as const) {
      const { container, unmount } = render(<PictureTile {...sample({ status, backing: 'light' })} />);
      const root = container.firstElementChild!;
      expect(root.classList.contains('ds-picture--backed')).toBe(status !== 'problem');
      expect(container.querySelector('.ds-picture__stage')!.classList.contains('ds-picture__stage--light')).toBe(status === 'ready');
      unmount();
    }
  });

  it('passes the size to the style only when both sides are known', () => {
    const { container, rerender } = render(<PictureTile {...sample({ width: 2000, height: 200, scalable: false })} />);
    const root = () => container.firstElementChild as HTMLElement;
    expect(root()).toHaveClass('ds-picture--sized', 'ds-picture--wide');
    expect(root().style.getPropertyValue('--_fit')).toBe('min(calc(var(--size-picture-max-height) * 10), 2000px)');
    rerender(<PictureTile {...sample({ width: undefined })} />);
    expect(root()).not.toHaveClass('ds-picture--sized');
    expect(root().style.getPropertyValue('--_ratio')).toBe('');
  });

  it('has no detectable accessibility violations in any state', async () => {
    const { container } = render(
      <>
        <PictureTile {...sample()} />
        <PictureTile {...sample({ name: 'Two', onOpen: undefined })} />
        <PictureTile {...sample({ status: 'making', makingLabel: 'Being made…' })} />
        <PictureTile {...sample({ status: 'loading', loadingLabel: 'Loading' })} />
        <PictureTile {...sample({ status: 'problem', problem: { text: 'Not found.', action } })} />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('PictureGroup', () => {
  it('is a named list with two or more, with two tab stops per picture', async () => {
    const user = userEvent.setup();
    render(<PictureGroup pictures={numbered(3)} {...groupLabels(3)} />);
    expect(screen.getByRole('list', { name: '3 pictures' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    for (let i = 0; i < 6; i += 1) await user.tab();
    expect(document.activeElement).toHaveAccessibleName('More actions for 3. Two arcs');
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('has no list role with one picture, and keeps its elements when a second arrives', () => {
    const { rerender } = render(<PictureGroup pictures={numbered(2).slice(0, 1)} {...groupLabels(1)} />);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    const image = document.querySelector('img');
    rerender(<PictureGroup pictures={numbered(2)} {...groupLabels(2)} />);
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(document.querySelector('img')).toBe(image);
  });

  it('asks for two columns with two or four pictures, three otherwise', () => {
    for (const [count, three] of [[2, false], [3, true], [4, false], [6, true], [8, true]] as const) {
      const { container, unmount } = render(<PictureGroup pictures={numbered(count)} {...groupLabels(count)} />);
      expect(container.firstElementChild!.classList.contains('ds-picture-group--three')).toBe(three);
      unmount();
    }
  });

  it('shows six, then the rest on demand, and moves focus to the first new picture', async () => {
    const user = userEvent.setup();
    render(<PictureGroup pictures={numbered(8)} {...groupLabels(8)} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Open 7. Spiral' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: /Show/ })).not.toBeInTheDocument();
  });

  it('focuses the item itself when the first new picture has no control', async () => {
    const user = userEvent.setup();
    const pictures = numbered(7);
    pictures[6] = { ...pictures[6]!, status: 'making', makingLabel: 'Being made…' };
    render(<PictureGroup pictures={pictures} {...groupLabels(7)} />);
    await user.click(screen.getByRole('button', { name: 'Show 1 more' }));
    const item = screen.getAllByRole('listitem')[6]!;
    expect(item).toHaveFocus();
    expect(item).toHaveAttribute('tabindex', '-1');
  });

  it('starts open with defaultExpanded and moves no focus', () => {
    render(<PictureGroup pictures={numbered(8)} {...groupLabels(8)} defaultExpanded />);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(document.body).toHaveFocus();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<PictureGroup pictures={numbered(8)} {...groupLabels(8)} />);
    await expectNoA11yViolations(container);
  });

  it('opens the lightbox from a tile, and Escape returns focus to it', async () => {
    function Host() {
      const [index, setIndex] = useState<number | null>(null);
      const pictures = numbered(3).map((picture, i) => ({ ...picture, onOpen: () => setIndex(i) }));
      return (
        <>
          <PictureGroup pictures={pictures} {...groupLabels(3)} />
          <Lightbox
            open={index !== null}
            onClose={() => setIndex(null)}
            images={pictures.map((p) => ({ src: p.src!, alt: p.name, name: p.name, description: p.description }))}
            index={index ?? 0}
            onIndexChange={setIndex}
            getLabel={(n, count) => `${pictures[n - 1]!.name}, ${n} of ${count}`}
            previousLabel="Previous image"
            nextLabel="Next image"
            closeLabel="Close"
          />
        </>
      );
    }
    const user = userEvent.setup();
    render(<Host />);
    const second = screen.getByRole('button', { name: 'Open 2. Closed circle' });
    second.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('2. Closed circle, 2 of 3');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(second).toHaveFocus();
  });
});
