import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { ResultPreview } from '../ResultPreview/ResultPreview';
import { AppShell } from './AppShell';
import type { SideKind } from './side-layout';

let windowWidth = 1280;
let reducedMotion = false;

beforeEach(() => {
  windowWidth = 1280;
  reducedMotion = false;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: (entries: unknown[]) => void) {}
      // As a browser does, an observer reports once when it starts.
      observe(target: Element) {
        this.callback([{ target, contentRect: { width: (target as HTMLElement).clientWidth } }]);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reducedMotion, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ds-app-shell__body') ? windowWidth - 72 : 0;
  });
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const commitPanel = vi.fn();
const commitPreview = vi.fn();
const mounts = vi.fn();
function PanelContent() {
  useEffect(() => void mounts(), []);
  return <p>panel content</p>;
}

function Shell({ kind, resizablePanel = false, saved = null }: { kind: SideKind; resizablePanel?: boolean; saved?: number | null }) {
  const [width, setWidth] = useState(saved);
  const resize = { valueText: (px: number) => `${px} pixels` };
  return (
    <AppShell
      rail={<nav aria-label="Orgs">rail</nav>}
      sideOpen
      sideLabel="Side panel"
      sideKind={kind}
      sideResize={resizablePanel ? { ...resize, label: 'Side panel width', width: 300, onCommit: commitPanel } : undefined}
      previewResize={{
        ...resize,
        label: 'Preview width',
        width,
        onCommit: (px) => {
          commitPreview(px);
          setWidth(px);
        },
      }}
      announcements={{ preview: kind === 'preview' ? 'Result open: Launch plan' : '' }}
      side={
        <ResultPreview open={kind === 'preview'} panel={<PanelContent />} tabsLabel="Side area" panelTabLabel="Panel" resultTabLabel="Result" title="Launch plan">
          body
        </ResultPreview>
      }
    >
      <p>centre</p>
    </AppShell>
  );
}

const panel = () => document.getElementById('side-panel')!;
const width = () => panel().style.getPropertyValue('--ds-side-width');

beforeEach(() => {
  commitPanel.mockClear();
  commitPreview.mockClear();
  mounts.mockClear();
});

describe('AppShell with a result preview', () => {
  it.each([false, true])('opens to the default width with a glide, without remounting the panel (resizable panel: %s)', (resizablePanel) => {
    const { rerender } = render(<Shell kind="panel" resizablePanel={resizablePanel} />);
    expect(panel()).not.toHaveClass('ds-app-shell__side--preview');
    rerender(<Shell kind="preview" resizablePanel={resizablePanel} />);
    expect(panel()).toHaveClass('ds-app-shell__side--preview');
    expect(width()).toBe('564px');
    expect(panel()).toHaveAttribute('data-glide');
    act(() => void vi.advanceTimersByTime(200));
    expect(panel()).not.toHaveAttribute('data-glide');
    expect(screen.getByRole('separator', { name: 'Preview width' })).toHaveAttribute('aria-valuemin', '360');
    expect(mounts).toHaveBeenCalledTimes(1);
  });

  it('goes back at once to the panel as it was', () => {
    const { rerender } = render(<Shell kind="preview" resizablePanel />);
    rerender(<Shell kind="panel" resizablePanel />);
    expect(width()).toBe('300px');
    expect(panel()).not.toHaveAttribute('data-glide');
    expect(screen.getByRole('separator', { name: 'Side panel width' })).toBeInTheDocument();
  });

  it('leaves a fixed panel with no width of its own', () => {
    const { rerender } = render(<Shell kind="preview" />);
    rerender(<Shell kind="panel" />);
    expect(panel()).not.toHaveAttribute('style', expect.stringContaining('--ds-side-width'));
    expect(panel()).not.toHaveClass('ds-app-shell__side--resizable');
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  it('does not glide under reduced motion', () => {
    reducedMotion = true;
    const { rerender } = render(<Shell kind="panel" />);
    rerender(<Shell kind="preview" />);
    expect(width()).toBe('564px');
    expect(panel()).not.toHaveAttribute('data-glide');
  });

  it('commits to the preview width, and a double click returns to half', () => {
    render(<Shell kind="preview" saved={400} resizablePanel />);
    expect(width()).toBe('400px');
    fireEvent.doubleClick(screen.getByRole('separator'));
    expect(commitPreview).toHaveBeenCalledWith(null);
    expect(commitPanel).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(200));
    expect(width()).toBe('564px');
  });

  it('a key pending on the preview is never committed to the panel', () => {
    const { rerender } = render(<Shell kind="preview" resizablePanel />);
    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowLeft' });
    rerender(<Shell kind="panel" resizablePanel />);
    expect(commitPreview).toHaveBeenCalledWith(580);
    expect(commitPanel).not.toHaveBeenCalled();
  });

  it('announces politely what opened, and passes axe', async () => {
    const { container } = render(<Shell kind="preview" />);
    expect(screen.getByText('Result open: Launch plan')).toHaveAttribute('role', 'status');
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it('adds no live region without the option', () => {
    const { container } = render(
      <AppShell rail={<nav aria-label="Orgs">rail</nav>}>
        <p>centre</p>
      </AppShell>,
    );
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(3);
  });
});
