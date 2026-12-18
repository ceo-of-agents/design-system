import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChangeLookModal } from './ChangeLookModal';
import type { ChangeLookLabels, ChangeLookModalProps } from './ChangeLookModal';

const labels: ChangeLookLabels = {
  title: 'Change look: Research',
  close: 'Close',
  preview: 'Preview',
  sample: 'This is how your messages look.',
  tabsLabel: 'Look',
  tabs: { icon: 'Icon', colour: 'Colour', picture: 'Picture' },
  searchIcons: 'Search icons',
  suggested: 'Suggested',
  allIcons: 'All icons',
  noIcon: 'No icon matches "{query}". Try another word.',
  loadingIcons: 'Loading icons…',
  colour: 'Colour',
  lookNames: { neutral: 'Neutral', steel: 'Steel', silver: 'Silver', blue: 'Blue', navy: 'Navy', pink: 'Pink', fuchsia: 'Fuchsia', plum: 'Plum', lime: 'Lime', moss: 'Moss' },
  custom: 'Custom',
  colourCode: 'Colour code',
  colourError: 'Use a colour code like #60A5FA.',
  privacy: 'This picture is saved in the org folder.',
  dropHere: 'Drop a picture here',
  choosePicture: 'Choose a picture',
  removePicture: 'Remove picture',
  resetDefault: 'Reset to default',
  resetNote: 'The picture is deleted too.',
  cancel: 'Cancel',
  save: 'Save',
  saving: 'Saving…',
  conflictTitle: 'This look was changed elsewhere',
  conflict: 'Keep yours or use the new one?',
  keepMine: 'Keep mine',
  useNew: 'Use the new one',
};

function props(extra: Partial<ChangeLookModalProps> = {}): ChangeLookModalProps {
  return {
    open: true,
    inline: true,
    onClose: () => undefined,
    name: 'Research',
    value: { look: 'blue', icon: 'chat' },
    onChange: () => undefined,
    tab: 'icon',
    onTabChange: () => undefined,
    labels,
    icons: { suggested: ['chat'], all: ['chat', 'clock', 'terminal'] },
    iconQuery: '',
    onIconQueryChange: () => undefined,
    hex: '#60A5FA',
    onHexChange: () => undefined,
    onSave: () => undefined,
    ...extra,
  };
}

describe('ChangeLookModal', () => {
  it('is a dialog named by its title with a preview and three tabs', () => {
    render(<ChangeLookModal {...props()} />);
    expect(screen.getByRole('dialog', { name: 'Change look: Research' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Preview' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Icon', 'Colour', 'Picture']);
    expect(screen.getAllByRole('radiogroup', { name: 'Suggested' })).toHaveLength(1);
  });

  it('picks an icon and moves with the arrow keys, and Save stays disabled until there is a change', async () => {
    const onChange = vi.fn();
    render(<ChangeLookModal {...props({ onChange })} />);
    const chats = screen.getAllByRole('radio', { name: 'chat' });
    expect(chats[0]).toHaveAttribute('aria-checked', 'true');
    chats[0]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('picks a look on the colour tab and shows the code error', async () => {
    const onChange = vi.fn();
    render(<ChangeLookModal {...props({ tab: 'colour', onChange, hexInvalid: true, canSave: true })} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Moss' }));
    expect(onChange).toHaveBeenCalledWith({ look: 'moss', icon: 'chat' });
    expect(screen.getByRole('alert')).toHaveTextContent('Use a colour code like #60A5FA.');
    expect(screen.getByRole('textbox', { name: 'Colour code' })).toBeInvalid();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('says when no icon matches and draws the conflict choice', async () => {
    const onKeepMine = vi.fn();
    const onUseNew = vi.fn();
    render(<ChangeLookModal {...props({ iconQuery: 'zzz', conflict: true, onKeepMine, onUseNew })} />);
    expect(screen.getByText('No icon matches "zzz". Try another word.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Keep mine' }));
    expect(onKeepMine).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Use the new one' }));
    expect(onUseNew).toHaveBeenCalledOnce();
  });
  it('draws the colour wheel and the lightness slider with the hex as value text', () => {
    render(<ChangeLookModal {...props({ tab: 'colour', wheel: { hue: 217, saturation: 70, lightness: 68 }, labels: { ...labels, hueSaturation: 'Hue and saturation', lightness: 'Lightness' } })} />);
    const wheel = screen.getByRole('slider', { name: 'Hue and saturation' });
    expect(wheel).toHaveAttribute('aria-valuemax', '360');
    expect(wheel).toHaveAttribute('aria-valuetext', '#60A5FA');
    expect(screen.getByRole('slider', { name: 'Lightness' })).toBeInTheDocument();
  });

  it('draws visible labels above the sliders and the zoom value beside it', () => {
    const crop = { src: 'x.png', zoom: 1.5, zoomText: '1.5x' };
    render(<ChangeLookModal {...props({ tab: 'picture', hasPicture: true, crop, labels: { ...labels, zoom: 'Zoom' } })} />);
    expect(screen.getByText('Zoom', { selector: 'label' })).toBeVisible();
    expect(screen.getByText('1.5x')).toBeVisible();
  });

  it('draws the conflict as a warning alert', () => {
    render(<ChangeLookModal {...props({ conflict: true })} />);
    const alert = screen.getByText(/changed elsewhere/).closest('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert!.className).toContain('warning');
  });

  it('draws the conflict as a titled banner with two quiet small actions on the title line', () => {
    render(<ChangeLookModal {...props({ conflict: true })} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('ds-banner--titled', 'ds-banner--actions');
    expect(alert.querySelector('.ds-banner__title')).toHaveTextContent('This look was changed elsewhere');
    expect(alert.querySelector('.ds-banner__text')).toHaveTextContent('Keep yours or use the new one?');
    const buttons = [...alert.querySelectorAll('.ds-banner__actions button')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Keep mine', 'Use the new one']);
    for (const b of buttons) expect(b).toHaveClass('ds-button--quiet', 'ds-button--sm');
  });

  it('draws the crop frame as a described group with a zoom slider', () => {
    const crop = { src: 'x.png', zoom: 1.5, zoomText: '1.5x', small: true };
    render(<ChangeLookModal {...props({ tab: 'picture', hasPicture: true, crop, labels: { ...labels, cropFrame: 'Crop the picture', cropHint: 'Drag to move.', zoom: 'Zoom', smallPicture: 'Small picture: it may look blurry.' } })} />);
    expect(screen.getByRole('group', { name: 'Crop the picture' })).toHaveAccessibleDescription('Drag to move.');
    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveAttribute('aria-valuetext', '1.5x');
    expect(screen.getByText('Small picture: it may look blurry.')).toBeInTheDocument();
  });
});
