import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { Banner } from './Banner';

describe('Banner', () => {
  it('defaults to a warning with an icon, the text and one quiet small button', () => {
    render(
      <Banner actionLabel="Check again" onAction={() => undefined}>
        Work is paused until this is fixed.
      </Banner>,
    );
    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('ds-banner', 'ds-banner--warning');
    expect(banner.querySelector('svg.ds-banner__icon')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Check again' });
    expect(button).toHaveClass('ds-button--quiet', 'ds-button--sm');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('puts a heading on its own line and marks the banner as titled', () => {
    render(<Banner heading="Work is paused">Reconnect to continue.</Banner>);
    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('ds-banner--titled');
    expect(banner.querySelector('.ds-banner__title')).toHaveTextContent('Work is paused');
  });

  it('keeps the icon on the title line in CSS', () => {
    const css = readFileSync(join(__dirname, 'Banner.css'), 'utf8');
    expect(css).toMatch(/\.ds-banner--titled \.ds-banner__icon\s*\{[^}]*align-self:\s*start[^}]*margin-block-start:\s*var\(--space-4\)/);
  });

  it('puts the buttons on the title line, centred on it, and below the text when stacked (stylesheet contract)', () => {
    const css = readFileSync(join(__dirname, 'Banner.css'), 'utf8');
    expect(css).toMatch(/\.ds-banner--titled \.ds-banner__actions\s*\{[^}]*grid-area:\s*actions[^}]*align-self:\s*center/);
    expect(css).toMatch(/\.ds-banner--actions\[data-stacked\]\s*\{[^}]*"icon title"\s*"\. text"\s*"\. actions"/);
    expect(css).toMatch(/\.ds-banner--actions\[data-stacked\] \.ds-banner__actions\s*\{[^}]*justify-self:\s*start[^}]*margin-block-start:\s*var\(--space-8\)/);
  });

  it('takes a second quiet action ("Dismiss") after the first, both quiet and small', async () => {
    const onSecondary = vi.fn();
    render(
      <Banner heading="Skills need attention" actionLabel="Review" secondaryLabel="Dismiss" onSecondary={onSecondary}>
        Two skills changed outside the app.
      </Banner>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Review', 'Dismiss']);
    for (const b of buttons) expect(b).toHaveClass('ds-button--quiet', 'ds-button--sm');
    await userEvent.click(buttons[1]!);
    expect(onSecondary).toHaveBeenCalledOnce();
  });

  describe('where the actions of a titled banner sit', () => {
    let observers: Array<() => void> = [];
    let width = 600;
    let titleScroll = 100;
    const titleClient = 200;
    beforeEach(() => {
      observers = [];
      width = 600;
      titleScroll = 100;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            observers.push(callback);
          }
          observe() {}
          disconnect() {}
        },
      );
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ width }) as DOMRect);
      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => titleScroll);
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => titleClient);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });
    const draw = () =>
      render(
        <Banner heading="Skills need attention" actionLabel="Review" secondaryLabel="Dismiss">
          Two skills changed outside the app.
        </Banner>,
      ).container.firstElementChild as HTMLElement;

    it('keeps them on the title line at size.chat.min (560) and wider when the title fits', () => {
      width = 560;
      expect(draw()).not.toHaveAttribute('data-stacked');
    });

    it('drops them to their own row under 560', () => {
      width = 559;
      expect(draw()).toHaveAttribute('data-stacked', 'true');
    });

    it('drops them when the title would wrap beside them', () => {
      titleScroll = 260;
      expect(draw()).toHaveAttribute('data-stacked', 'true');
    });

    it('follows the banner as it is resized', () => {
      const banner = draw();
      expect(banner).not.toHaveAttribute('data-stacked');
      width = 420;
      act(() => observers.forEach((callback) => callback()));
      expect(banner).toHaveAttribute('data-stacked', 'true');
      width = 700;
      act(() => observers.forEach((callback) => callback()));
      expect(banner).not.toHaveAttribute('data-stacked');
    });

    it('does not measure a banner without a title or without actions', () => {
      width = 300;
      const { container } = render(<Banner actionLabel="Check again">Work is paused.</Banner>);
      expect(container.firstElementChild).not.toHaveAttribute('data-stacked');
      const second = render(<Banner heading="Title">Text</Banner>);
      expect(second.container.firstElementChild).not.toHaveAttribute('data-stacked');
    });
  });

  it('takes a second, primary action after the quiet one', async () => {
    const onPrimary = vi.fn();
    render(
      <Banner actionLabel="Check again" primaryLabel="Install" onPrimary={onPrimary}>
        Node is missing.
      </Banner>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Check again', 'Install']);
    expect(buttons[0]).toHaveClass('ds-button--quiet', 'ds-button--sm');
    expect(buttons[1]).toHaveClass('ds-button--primary', 'ds-button--sm');
    await userEvent.click(buttons[1]!);
    expect(onPrimary).toHaveBeenCalledTimes(1);
  });

  it.each(['warning', 'danger', 'neutral'] as const)('draws the %s tone with an icon', (tone) => {
    render(<Banner tone={tone}>Text</Banner>);
    expect(screen.getByRole('status')).toHaveClass(`ds-banner--${tone}`);
    expect(document.querySelector('.ds-banner__icon')).toBeInTheDocument();
  });

  it('is role status by default and alert when it appears in the view', () => {
    const { rerender } = render(<Banner>Loaded with the page</Banner>);
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(<Banner role="alert">Inserted just now</Banner>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('calls the action and can show it busy', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Banner tone="danger" actionLabel="Try again" onAction={onAction}>
        Sync failed.
      </Banner>,
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    rerender(
      <Banner tone="danger" actionLabel="Try again" onAction={onAction} actionBusy>
        Sync failed.
      </Banner>,
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveAttribute('aria-busy', 'true');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <Banner tone="danger" actionLabel="Try again">
        Sync failed.
      </Banner>,
    );
    await expectNoA11yViolations(container);
  });
});
