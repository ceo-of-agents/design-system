import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { Tooltip } from '../Tooltip/Tooltip';
import { expectNoA11yViolations } from '../_internal/axe';
import { durationMs } from '../_internal/motion';
import { ResultFullView } from './ResultFullView';
import type { ResultFullViewProps } from './ResultFullView';

const doc = (over: Partial<Extract<ResultFullViewProps, { kind: 'document' }>> = {}) => (
  <ResultFullView kind="document" open onClose={() => undefined} title="Launch plan" meta="Document, by Sam" closeLabel="Close" closeShortcut="Esc" {...over}>
    {over.children ?? <p>the text</p>}
  </ResultFullView>
);
const page = (over: Partial<Extract<ResultFullViewProps, { kind: 'page' }>> = {}) => (
  <ResultFullView kind="page" isolated="Isolated page" open onClose={() => undefined} title="Price page" closeLabel="Close" {...over}>
    <p>the page</p>
  </ResultFullView>
);
const esc = (node: Element, init: KeyboardEventInit = {}) => fireEvent.keyDown(node, { key: 'Escape', ...init });

describe('ResultFullView', () => {
  it('is a modal dialog named by the title, portalled, with the rest inert', () => {
    const { container, unmount } = render(<div>{doc()}</div>);
    const dialog = screen.getByRole('dialog', { name: 'Launch plan' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.parentElement).toBe(document.body);
    expect(container).toHaveAttribute('inert');
    unmount();
    expect(container).not.toHaveAttribute('inert');
  });

  it('a document focuses its scrolling body, handed to the app', () => {
    const bodyRef = createRef<HTMLDivElement>();
    render(doc({ bodyRef }));
    expect(bodyRef.current).toHaveFocus();
    expect(bodyRef.current).toContainElement(screen.getByText('the text'));
  });

  it('a page focuses Close, and hands out the element of the page', () => {
    const bodyRef = createRef<HTMLDivElement>();
    render(page({ bodyRef }));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    expect(bodyRef.current).toHaveClass('ds-result-full-view__page');
    expect(bodyRef.current).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('Isolated page')).toBeInTheDocument();
  });

  it('keeps Tab inside: header, content, header again', async () => {
    const user = userEvent.setup();
    const bodyRef = createRef<HTMLDivElement>();
    render(
      <>
        <button type="button">behind</button>
        {page({ bodyRef, actions: <button type="button">Show in folder</button>, newVersion: 'There is a new version', updateLabel: 'Update' })}
      </>,
    );
    const close = screen.getByRole('button', { name: 'Close' });
    await user.tab();
    expect(screen.getByRole('button', { name: 'Update' })).toHaveFocus();
    await user.tab();
    expect(bodyRef.current).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Show in folder' })).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(bodyRef.current).toHaveFocus();
  });

  it('gives focus back to what opened it, or where the app asks', async () => {
    const user = userEvent.setup();
    function Host({ back }: { back: boolean }) {
      const [open, setOpen] = useState(false);
      const composer = useRef<HTMLInputElement>(null);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Enlarge
          </button>
          <input ref={composer} aria-label="composer" />
          {doc({ open, onClose: () => setOpen(false), returnFocus: back ? composer : undefined })}
        </>
      );
    }
    const { rerender } = render(<Host back={false} />);
    await user.click(screen.getByRole('button', { name: 'Enlarge' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Enlarge' })).toHaveFocus();
    rerender(<Host back />);
    await user.click(screen.getByRole('button', { name: 'Enlarge' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('textbox', { name: 'composer' })).toHaveFocus();
  });

  it('Escape closes once and reaches nothing behind; composing and handled ones are left alone', () => {
    const onClose = vi.fn();
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        {doc({ onClose, children: <input aria-label="field" onKeyDown={(e) => e.currentTarget.value === 'taken' && e.preventDefault()} /> })}
      </div>,
    );
    const field = screen.getByRole('textbox');
    esc(field, { isComposing: true });
    fireEvent.change(field, { target: { value: 'taken' } });
    esc(field);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: '' } });
    outer.mockClear();
    esc(field);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('one Escape closes also while a header tooltip is open', () => {
    const onClose = vi.fn();
    render(
      doc({
        onClose,
        actions: (
          <Tooltip content="Show in folder" forceOpen>
            <button type="button">Show</button>
          </Tooltip>
        ),
      }),
    );
    esc(screen.getByRole('button', { name: 'Show' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a new version has Update, after which focus is on Close', async () => {
    const onUpdate = vi.fn();
    const user = userEvent.setup();
    render(page({ newVersion: 'There is a new version', updateLabel: 'Update', onUpdate }));
    expect(screen.getByRole('status')).toHaveTextContent('There is a new version');
    await user.click(screen.getByRole('button', { name: 'Update' }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('a stopped page: the message and its button replace the content, and take the focus the page had', () => {
    const bodyRef = createRef<HTMLDivElement>();
    const { rerender } = render(page({ bodyRef }));
    act(() => bodyRef.current!.focus());
    rerender(page({ bodyRef, status: 'message', message: { title: 'This page stopped responding.', actionLabel: 'Open it again' } }));
    expect(screen.queryByText('the page')).not.toBeInTheDocument();
    expect(bodyRef.current).toBeNull();
    expect(screen.getByRole('button', { name: 'Open it again' })).toHaveFocus();
    expect(screen.getByText('Isolated page')).toBeInTheDocument();
    rerender(page({ bodyRef }));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('draws the banner above the page line', () => {
    render(page({ banner: <p>file gone</p> }));
    const line = screen.getByText('Isolated page');
    expect(screen.getByText('file gone').compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('the page')).toBeInTheDocument();
  });

  it('keeps the window buttons clear only when asked', () => {
    const { rerender } = render(doc());
    expect(screen.getByRole('banner', { hidden: true })).not.toHaveClass('has-window-inset');
    rerender(doc({ windowButtonsInset: true }));
    expect(screen.getByRole('banner', { hidden: true })).toHaveClass('has-window-inset');
  });

  describe('onOpened', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const wait = () => act(() => void vi.advanceTimersByTime(durationMs('base') + durationMs('fast')));

    it('is called once, at the end of the fade', () => {
      const onOpened = vi.fn();
      render(page({ onOpened }));
      expect(onOpened).not.toHaveBeenCalled();
      fireEvent.animationEnd(screen.getByText('the page'));
      expect(onOpened).not.toHaveBeenCalled();
      fireEvent.animationEnd(screen.getByRole('dialog'));
      wait();
      expect(onOpened).toHaveBeenCalledTimes(1);
    });

    it('is called without any animation, and again at the next opening', () => {
      const onOpened = vi.fn();
      const { rerender } = render(page({ onOpened }));
      wait();
      expect(onOpened).toHaveBeenCalledTimes(1);
      rerender(page({ onOpened, open: false }));
      wait();
      rerender(page({ onOpened }));
      wait();
      expect(onOpened).toHaveBeenCalledTimes(2);
    });

    it('is not called after closing or unmounting before the end', () => {
      const onOpened = vi.fn();
      const { rerender } = render(page({ onOpened }));
      rerender(page({ onOpened, open: false }));
      wait();
      const second = render(page({ onOpened }));
      second.unmount();
      wait();
      expect(onOpened).not.toHaveBeenCalled();
    });
  });

  it('wideTables adds the look only when asked', () => {
    const { rerender, container } = render(<MarkdownBody>text</MarkdownBody>);
    expect(container.firstElementChild).toHaveClass('ds-markdown', { exact: true });
    rerender(<MarkdownBody wideTables>text</MarkdownBody>);
    expect(container.firstElementChild).toHaveClass('ds-markdown--wide-tables');
    expect(container.firstElementChild).not.toHaveAttribute('widetables');
  });

  it.each<[string, () => JSX.Element]>([
    ['document', () => doc({ working: true })],
    ['page', () => page({ newVersion: 'There is a new version', updateLabel: 'Update' })],
    ['message', () => page({ status: 'message', message: { title: 'This page stopped responding.', actionLabel: 'Open it again' } })],
  ])('passes axe: %s', async (_name, view) => {
    render(view());
    await expectNoA11yViolations(screen.getByRole('dialog'));
  });
});
