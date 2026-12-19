import { act, render, screen } from '@testing-library/react';
import { AppShell } from './AppShell';

const base = {
  rail: <nav aria-label="Orgs">rail</nav>,
  topBar: <header>top</header>,
};

describe('AppShell', () => {
  it('draws the regions in order', () => {
    render(
      <AppShell {...base} timeline={<div>timeline</div>} side={<div>side</div>} sideOpen>
        <p>centre</p>
      </AppShell>,
    );
    expect(screen.getByRole('main')).toHaveTextContent('centre');
    expect(screen.getByRole('complementary')).toHaveAttribute('id', 'side-panel');
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('names the side panel when given a label', () => {
    render(
      <AppShell {...base} side={<div>side</div>} sideOpen sideLabel="Side panel">
        x
      </AppShell>,
    );
    expect(screen.getByRole('complementary', { name: 'Side panel' })).toBeInTheDocument();
  });

  it('keeps the side panel in the document but hidden until the person opens it', () => {
    const { rerender } = render(
      <AppShell {...base} side={<div>side</div>}>
        x
      </AppShell>,
    );
    expect(document.getElementById('side-panel')).toHaveAttribute('hidden');
    rerender(
      <AppShell {...base} side={<div>side</div>} sideOpen>
        x
      </AppShell>,
    );
    expect(screen.getByRole('complementary')).toBeVisible();
  });

  it('docks or overlays the timeline by mode', () => {
    const { container, rerender } = render(
      <AppShell {...base} timeline={<div>timeline</div>} timelineOpen timelineMode="docked">
        x
      </AppShell>,
    );
    expect(container.querySelector('.ds-app-shell__timeline--docked')).not.toBeNull();
    rerender(
      <AppShell {...base} timeline={<div>timeline</div>} timelineOpen timelineMode="overlay">
        x
      </AppShell>,
    );
    expect(container.querySelector('.ds-app-shell__timeline--overlay')).not.toBeNull();
  });

  it('announces the waiting count politely, after a delay, and the other statuses at once', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <AppShell {...base} announcements={{ waiting: '1 waiting on you', phase: 'Thinking', dispatch: '2 tasks working' }}>
        x
      </AppShell>,
    );
    expect(screen.getByText('Thinking')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('2 tasks working').closest('[role="status"]')).not.toBeNull();
    rerender(
      <AppShell {...base} announcements={{ waiting: '4 waiting on you' }}>
        x
      </AppShell>,
    );
    expect(screen.queryByText('4 waiting on you')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('4 waiting on you')).toBeInTheDocument();
    vi.useRealTimers();
  });
});
