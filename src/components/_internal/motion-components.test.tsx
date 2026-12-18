import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '../Button/Button';
import { Card, InteractiveCard } from '../Card/Card';
import { Checkbox } from '../Checkbox/Checkbox';
import { EmptyState } from '../EmptyState/EmptyState';
import { IconButton } from '../IconButton/IconButton';
import { Tab, TabList, TabPanel, Tabs } from '../Tabs/Tabs';
import { readSrc, rule } from '../../../test/css-helpers';

const tokensOnly = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('motion v2 on the atoms and molecules', () => {
  it('Button, IconButton and an openable Card are pressable; a static Card is not', () => {
    render(
      <>
        <Button>Save</Button>
        <IconButton label="Close">x</IconButton>
        <InteractiveCard title="Open">body</InteractiveCard>
        <Card title="Static">body</Card>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('ds-pressable');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('ds-pressable');
    expect(screen.getByRole('button', { name: /Open/ })).toHaveClass('ds-pressable');
    expect(screen.getByRole('article')).not.toHaveClass('ds-pressable');
  });

  it('their own transition lists carry the press scale, so the class is not overridden', () => {
    for (const [file, selector] of [
      ['Button/Button.css', '.ds-button'],
      ['IconButton/IconButton.css', '.ds-icon-button'],
      ['Card/Card.css', '.ds-card--interactive'],
    ] as const) {
      expect(rule(readSrc(`components/${file}`), selector), file).toContain('scale var(--motion-duration-fast) var(--motion-easing-move)');
    }
  });

  it('the Button spinner fades in and stays a still arc under reduced motion', () => {
    const css = readSrc('components/Button/Button.css');
    expect(rule(css, '.ds-button .ds-spinner')).toContain('ds-fade-in var(--motion-duration-fast) var(--motion-easing-appear)');
    expect(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))).toContain('.ds-button .ds-spinner { animation: none; }');
  });

  it('the Checkbox check is a path of length 1, drawn on when the box turns on, instant under reduced motion', () => {
    const { container } = render(<Checkbox label="Notify me" />);
    expect(container.querySelector('.ds-checkbox__check path')).toHaveAttribute('pathLength', '1');
    const css = readSrc('components/Checkbox/Checkbox.css');
    expect(css).toContain('animation: ds-draw var(--motion-duration-fast) var(--motion-easing-draw) both');
    expect(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))).toContain('animation: none');
  });

  it('a busy conversation tab has a live Dot, and the selected background slides on one indicator', () => {
    const { container } = render(
      <Tabs defaultValue="a">
        <TabList aria-label="Chats">
          <Tab value="a" busy busyLabel="Working">Nora</Tab>
          <Tab value="b">Ada</Tab>
        </TabList>
        <TabPanel value="a">A</TabPanel>
        <TabPanel value="b">B</TabPanel>
      </Tabs>,
    );
    expect(screen.getByRole('img', { name: 'Working' })).toHaveClass('ds-live-halo');
    expect(container.querySelectorAll('.ds-tabs__indicator')).toHaveLength(1);
    const css = readSrc('components/Tabs/Tabs.css');
    expect(css).toContain('translate var(--motion-duration-base) var(--motion-easing-move)');
    expect(css).toMatch(/\.ds-tabs\[data-slide="ready"\] \.ds-tabs__indicator \{ transition: none; \}/);
  });

  it('the underline tabs draw no sliding indicator', () => {
    const { container } = render(
      <Tabs variant="underline" defaultValue="a">
        <TabList aria-label="Views"><Tab value="a">A</Tab></TabList>
      </Tabs>,
    );
    expect(container.querySelector('.ds-tabs__indicator')).toBeNull();
  });

  it('the empty state fades in once', () => {
    const { container } = render(<EmptyState title="Nothing waiting" />);
    expect(container.firstElementChild).toHaveClass('ds-fade-in');
  });

  it('menu and popover grow from the trigger side at the enter scale; the dialog adds the enter scale to its rise', () => {
    expect(readSrc('components/Menu/Menu.css')).toContain('scale: var(--motion-scale-enter)');
    expect(readSrc('components/Popover/Popover.css')).toContain('scale: var(--motion-scale-enter)');
    expect(readSrc('components/Dialog/Dialog.css')).toContain('scale: var(--motion-scale-enter)');
    const overlay = readSrc('components/_internal/overlay.css');
    expect(overlay).toContain('.ds-menu[data-side="top"],');
    expect(overlay).toContain('transform-origin: bottom left');
  });

  it('the disclosure folds its height with fold and move, the chevron turns, and both are instant under reduced motion', () => {
    const css = readSrc('components/Disclosure/Disclosure.css');
    expect(css).toContain('block-size var(--motion-duration-fold) var(--motion-easing-move)');
    expect(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))).toContain('::details-content { transition: none; }');
  });

  it('form errors enter fast and never shake; the confirm bar opens its height; links thicken fast', () => {
    const field = readSrc('components/FormField/FormField.css');
    expect(field).toContain('ds-enter var(--motion-duration-fast) var(--motion-easing-appear)');
    expect(tokensOnly(field)).not.toMatch(/shake/);
    expect(readSrc('components/ConfirmBar/ConfirmBar.css')).toContain('ds-confirm-bar-open var(--motion-duration-fold) var(--motion-easing-move)');
    expect(readSrc('components/Link/Link.css')).toContain('text-decoration-thickness var(--motion-duration-fast) var(--motion-easing-move)');
  });
});
