import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { PageLine } from '../PageLine/PageLine';
import { expectNoA11yViolations } from '../_internal/axe';
import { ResultPreview } from './ResultPreview';
import type { ResultPreviewProps } from './ResultPreview';

const base: ResultPreviewProps = {
  panel: <button type="button">in the panel</button>,
  tabsLabel: 'Side area',
  panelTabLabel: 'Panel',
  resultTabLabel: 'Result',
  panelCount: 2,
  panelTabName: 'Panel, 2 waiting on you',
  title: 'Launch plan',
  meta: 'Document, by Sam',
  actions: <button type="button">Close the result</button>,
};
const view = (over: Partial<ResultPreviewProps> = {}) => (
  <ResultPreview {...base} {...over}>
    <p>the result</p>
  </ResultPreview>
);

describe('ResultPreview', () => {
  it('shows the result tab first, and keeps the result mounted and hidden under the Panel tab', async () => {
    const onViewChange = vi.fn();
    const user = userEvent.setup();
    render(view({ onViewChange }));
    expect(screen.getByRole('tab', { name: 'Result' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Launch plan' })).toBeInTheDocument();
    const result = screen.getByText('the result');
    await user.click(screen.getByRole('tab', { name: 'Panel, 2 waiting on you' }));
    expect(onViewChange).toHaveBeenCalledWith('panel');
    expect(result).toBeInTheDocument();
    expect(result.closest('[role="tabpanel"]')).toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: 'in the panel' })).toBeVisible();
  });

  it('closed, draws only the panel content, which is the same node when it opens', () => {
    const { rerender } = render(view({ open: false }));
    const node = screen.getByText('in the panel');
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument();
    expect(screen.queryByText('the result')).not.toBeInTheDocument();
    rerender(view());
    expect(screen.getByText('in the panel')).toBe(node);
  });

  it('hands out the title, focusable by script, and the body', () => {
    const titleRef = createRef<HTMLHeadingElement>();
    const bodyRef = createRef<HTMLDivElement>();
    render(view({ titleRef, bodyRef }));
    titleRef.current!.focus();
    expect(titleRef.current).toHaveFocus();
    expect(titleRef.current).toHaveAttribute('tabindex', '-1');
    expect(bodyRef.current).toContainElement(screen.getByText('the result'));
  });

  it('Escape in the preview is taken; in the panel content it is left alone', () => {
    const onEscape = vi.fn();
    const outer = vi.fn();
    render(<div onKeyDown={outer}>{view({ onEscape })}</div>);
    fireEvent.keyDown(screen.getByRole('heading'), { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByText('in the panel'), { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it('loading: a named busy skeleton in place of the result', () => {
    render(view({ status: 'loading', loadingLabel: 'Loading Launch plan' }));
    expect(screen.getByRole('group', { name: 'Loading Launch plan' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('the result')).not.toBeInTheDocument();
  });

  it('a message with its one action', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(view({ status: 'message', message: { title: 'This file cannot be read.', actionLabel: 'Open in the default app', onAction } }));
    await user.click(screen.getByRole('button', { name: 'Open in the default app' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('a pager: the count, and an end that keeps focus and does nothing', async () => {
    const onNext = vi.fn();
    const user = userEvent.setup();
    render(view({ pager: { position: '1 of 3', previousLabel: 'Previous', nextLabel: 'Next', onNext } }));
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    const previous = screen.getByRole('button', { name: 'Previous' });
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    previous.focus();
    await user.keyboard('{Enter}');
    expect(previous).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it.each<[string, Partial<ResultPreviewProps>]>([
    ['ready', { notice: 'Isolated page', working: true }],
    ['panel view', { defaultView: 'panel' }],
    ['loading', { status: 'loading', loadingLabel: 'Loading' }],
    ['message', { status: 'message', message: { title: 'This file is empty.', tone: 'empty' } }],
    ['closed', { open: false }],
  ])('passes axe: %s', async (_name, over) => {
    const { container } = render(view(over));
    await expectNoA11yViolations(container);
  });
});

describe('ResultPreview with a page', () => {
  const stopped = { status: 'message', message: { title: 'This page stopped responding.', actionLabel: 'Open it again' } } as const;

  it('a stopped page gives the focus it had to the button', () => {
    const bodyRef = createRef<HTMLDivElement>();
    const { rerender } = render(view({ bodyLayout: 'fill', bodyRef }));
    bodyRef.current!.focus();
    rerender(view({ bodyLayout: 'fill', bodyRef, ...stopped }));
    expect(screen.getByRole('button', { name: 'Open it again' })).toHaveFocus();
  });

  it('a stopped page does not take focus from elsewhere', () => {
    const { rerender } = render(view({ bodyLayout: 'fill' }));
    screen.getByRole('button', { name: 'Close the result' }).focus();
    rerender(view({ bodyLayout: 'fill', ...stopped }));
    expect(screen.getByRole('button', { name: 'Close the result' })).toHaveFocus();
  });

  it('the page line keeps the sentence with the new version and its button', async () => {
    const onUpdate = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      view({ notice: <PageLine isolated="Isolated page" newVersion="There is a new version" updateLabel="Update" onUpdate={onUpdate} /> }),
    );
    expect(screen.getByText('Isolated page')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Update' }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
  });
});
