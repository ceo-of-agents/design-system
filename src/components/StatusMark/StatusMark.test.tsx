import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { StatusMark } from './StatusMark';
import type { StatusTone } from './StatusMark';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc, rule } from '../../../test/css-helpers';

const tones: StatusTone[] = ['done', 'working', 'waiting', 'action', 'failed', 'fine', 'syncing', 'live', 'stopped', 'unknown'];

describe('StatusMark', () => {
  it.each(tones)('says %s in text and hides the mark', (tone) => {
    const { container } = render(<StatusMark tone={tone}>Some status</StatusMark>);
    expect(container.firstElementChild).toHaveClass(`ds-status-mark--${tone}`);
    expect(screen.getByText('Some status')).toBeInTheDocument();
    expect(container.querySelector('.ds-status-mark__mark')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws a check for done and fine, an alert for action and failed', () => {
    const marks = (tone: StatusTone) => {
      const { container, unmount } = render(<StatusMark tone={tone}>Label</StatusMark>);
      const path = container.querySelector('svg')?.innerHTML ?? '';
      unmount();
      return path;
    };
    expect(marks('done')).toBe(marks('fine'));
    expect(marks('action')).toBe(marks('failed'));
    expect(marks('done')).not.toBe(marks('action'));
  });

  it('draws no icon for working and waiting (a dot or ring is drawn by CSS) and the spinner for syncing', () => {
    const { container, rerender } = render(<StatusMark tone="working">Working</StatusMark>);
    expect(container.querySelector('svg')).toBeNull();
    rerender(<StatusMark tone="waiting">Waiting</StatusMark>);
    expect(container.querySelector('svg')).toBeNull();
    rerender(<StatusMark tone="syncing">Syncing</StatusMark>);
    expect(container.querySelector('svg.ds-spinner')).not.toBeNull();
  });

  it('draws the 32 x 12 live mark as three rings, hidden from assistive technology', () => {
    const { container } = render(<StatusMark tone="live">Reading notes.md</StatusMark>);
    expect(container.querySelectorAll('.ds-status-mark__ring')).toHaveLength(3);
    expect(container.querySelector('.ds-status-mark__mark')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('draws a question mark for unknown and no icon for stopped (a square is drawn by CSS)', () => {
    const { container } = render(
      <>
        <StatusMark tone="unknown">Unknown</StatusMark>
        <StatusMark tone="stopped">Stopped</StatusMark>
      </>,
    );
    expect(container.querySelector('.ds-status-mark--unknown .ds-status-mark__mark')).toHaveTextContent('?');
    expect(container.querySelector('.ds-status-mark--stopped .ds-status-mark__mark')).toBeEmptyDOMElement();
  });

  it('draws only a decorative mark when it has no word', () => {
    const { container } = render(<StatusMark tone="stopped" />);
    expect(container.querySelector('.ds-status-mark__label')).toBeNull();
    expect(container.querySelector('.ds-status-mark__mark')).toHaveAttribute('aria-hidden', 'true');
  });

  it('can announce its label politely', () => {
    const { rerender } = render(<StatusMark tone="fine">hq OK</StatusMark>);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(
      <StatusMark tone="fine" announce>
        hq OK
      </StatusMark>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('hq OK');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        {tones.map((t) => (
          <StatusMark key={t} tone={t}>
            Status {t}
          </StatusMark>
        ))}
      </div>,
    );
    await expectNoA11yViolations(container);
  });

  it('restarts its fade on a tone change without re-creating the element', () => {
    const { container, rerender } = render(<StatusMark tone="working" announce>Working</StatusMark>);
    const root = container.firstElementChild as HTMLElement;
    const label = screen.getByRole('status');
    expect(root).toHaveClass('ds-status-mark--fade-0');
    rerender(<StatusMark tone="done" announce>Done</StatusMark>);
    expect(container.firstElementChild).toBe(root);
    expect(screen.getByRole('status')).toBe(label);
    expect(root).toHaveClass('ds-status-mark--fade-1');
    rerender(<StatusMark tone="done" announce>Done</StatusMark>);
    expect(root).toHaveClass('ds-status-mark--fade-1');
    rerender(<StatusMark tone="failed" announce>Failed</StatusMark>);
    expect(root).toHaveClass('ds-status-mark--fade-0');
  });

  it('fades opacity only, with the fast duration and appear easing; the global reduced rule makes it one frame (stylesheet contract)', () => {
    const css = readSrc('components/StatusMark/StatusMark.css');
    expect(rule(css, '.ds-status-mark--fade-0')).toContain('var(--motion-duration-fast) var(--motion-easing-appear)');
    expect(rule(css, '@keyframes ds-status-mark-appear-0')).toContain('opacity');
    expect(rule(css, '@keyframes ds-status-mark-appear-0')).not.toContain('transform');
    // No component rule turns the fade off: under reduced motion base.css shortens it to one frame.
    expect(css).not.toMatch(/\.ds-status-mark--fade-1 \{ animation: none; \}/);
    expect(rule(readSrc('base.css'), '@media (prefers-reduced-motion: reduce) {\n  *,\n  *::before,\n  *::after')).toContain('animation-duration: var(--motion-duration-frame)');
  });

  it('breathes only while working (halo on the mark), pops once on done, and only fades on failed', () => {
    const mark = (tone: StatusTone) => {
      const { container, unmount } = render(<StatusMark tone={tone}>Label</StatusMark>);
      const cls = container.querySelector('.ds-status-mark__mark')?.className ?? '';
      unmount();
      return cls;
    };
    expect(mark('working')).toContain('ds-live-halo');
    expect(mark('working')).not.toContain('ds-pop');
    expect(mark('done')).toContain('ds-pop');
    for (const tone of ['failed', 'action', 'waiting', 'fine', 'stopped', 'unknown', 'syncing'] as const) {
      expect(mark(tone)).not.toMatch(/ds-live-halo|ds-pop/);
    }
  });

  it('puts the live mark and the working dot on the shared phase', () => {
    const { container } = render(<StatusMark tone="working">Working</StatusMark>);
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--ds-live-phase')).toMatch(/^-?\d+ms$/);
  });

  it('centres the unknown question mark in its 12 px box: the line is as tall as the box', () => {
    const css = readFileSync(join(__dirname, 'StatusMark.css'), 'utf8');
    expect(css).toContain('.ds-status-mark--unknown .ds-status-mark__mark { font: var(--font-caption); line-height: var(--size-icon-12); }');
  });
});
