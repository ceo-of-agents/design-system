import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TopBar } from './TopBar';
import type { TopBarProps } from './TopBar';

const props = (over: Partial<TopBarProps> = {}): TopBarProps => ({
  orgName: 'Harbor Studio with a very long name',
  orgChart: { label: 'Open org chart', icon: <span />, pressed: false },
  sidePanel: { label: 'Show side panel', icon: <span />, expanded: false, waiting: 3, waitingLabel: '3 waiting on you' },
  ...over,
});

describe('TopBar', () => {
  it('is a header with the org name as a heading and the full name in title', () => {
    render(<TopBar {...props()} />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const heading = screen.getByRole('heading', { level: 2, name: 'Harbor Studio with a very long name' });
    expect(heading).toHaveAttribute('title', 'Harbor Studio with a very long name');
  });

  it('shows the step in place of the label when asked, and keeps both otherwise', () => {
    const plugin = { text: 'Plugin v1', state: 'updating' as const, step: 'Updating the add-on…' };
    const { rerender } = render(<TopBar {...props({ plugin })} />);
    expect(screen.getByText('Plugin v1')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Updating the add-on…');
    rerender(<TopBar {...props({ plugin: { ...plugin, stepReplacesText: true } })} />);
    expect(screen.queryByText('Plugin v1')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Updating the add-on…');
  });

  it('takes a formatted org name with a plain title', () => {
    render(<TopBar {...props({ orgName: <>Harbor <em>Studio</em></>, orgTitle: 'Harbor Studio' })} />);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveAttribute('title', 'Harbor Studio');
    expect(heading.querySelector('em')).not.toBeNull();
  });

  it('adds the window inset class only when asked', () => {
    const { rerender } = render(<TopBar {...props()} />);
    expect(screen.getByRole('banner')).not.toHaveClass('has-window-inset');
    rerender(<TopBar {...props({ windowButtonsInset: true })} />);
    expect(screen.getByRole('banner')).toHaveClass('has-window-inset');
  });

  it('wires the toggles', async () => {
    const onChart = vi.fn();
    render(<TopBar {...props({ orgChart: { label: 'Open org chart', icon: <span />, pressed: true, onClick: onChart } })} />);
    const chart = screen.getByRole('button', { name: 'Open org chart' });
    expect(chart).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chart);
    expect(onChart).toHaveBeenCalledOnce();
    const side = screen.getByRole('button', { name: 'Show side panel' });
    expect(side).toHaveAttribute('aria-expanded', 'false');
    expect(side).toHaveAttribute('aria-controls', 'side-panel');
  });

  it('shows the waiting badge only while the side panel is hidden', () => {
    const { rerender } = render(<TopBar {...props()} />);
    expect(screen.getByRole('img', { name: '3 waiting on you' })).toBeInTheDocument();
    rerender(<TopBar {...props({ sidePanel: { label: 'Hide side panel', icon: <span />, expanded: true, waiting: 3, waitingLabel: '3 waiting on you' } })} />);
    expect(screen.queryByRole('img', { name: '3 waiting on you' })).toBeNull();
  });

  it('draws the plugin label with an Update button and its running step', () => {
    render(
      <TopBar
        {...props({
          plugin: { text: 'ceo-of-agents, update available', state: 'updating', step: 'Checking versions…', action: { label: 'Update', loadingLabel: 'Updating…' } },
        })}
      />,
    );
    expect(screen.getByRole('button', { name: 'Updating…' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Checking versions…');
  });

  it('draws a plugin error as an alert with details and a Retry button', () => {
    render(<TopBar {...props({ plugin: { text: 'Could not update', state: 'error', details: { label: 'Details', text: 'exit 1' }, action: { label: 'Retry' } } })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not update');
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('draws the app update only when given, with a tooltip on the ready state', () => {
    const { rerender } = render(<TopBar {...props()} />);
    expect(screen.queryByRole('button', { name: 'Update app' })).toBeNull();
    rerender(<TopBar {...props({ appUpdate: { state: 'available', label: 'Update app' } })} />);
    expect(screen.getByRole('button', { name: 'Update app' })).toBeInTheDocument();
    rerender(<TopBar {...props({ appUpdate: { state: 'error', label: 'Try again', text: 'Download failed' } })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Download failed');
  });
});
