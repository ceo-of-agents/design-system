import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChangeLookModal } from './ChangeLookModal';
import type { ChangeLookLabels, ChangeLookModalProps, LookValue } from './ChangeLookModal';
import { LookIcon } from '../Icon/LookIcon';
import { lookIconNames, searchLookIcons } from '../Icon/look-icons';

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
  hueSaturation: 'Hue and saturation',
  lightness: 'Lightness',
  wheelValue: 'Hue {hue} degrees, saturation {saturation} percent, {hex}',
  cropFrame: 'Crop the picture',
  cropHint: 'Drag to move.',
  zoom: 'Zoom',
};

function base(extra: Partial<ChangeLookModalProps> = {}): ChangeLookModalProps {
  return {
    open: true,
    inline: true,
    onClose: () => undefined,
    name: 'Research',
    value: { color: '#FF0000', icon: 'wrench' },
    onChange: () => undefined,
    tab: 'colour',
    onTabChange: () => undefined,
    labels,
    icons: { suggested: ['wrench'], all: ['wrench', 'code'] },
    iconQuery: '',
    onIconQueryChange: () => undefined,
    hex: '#FF0000',
    onHexChange: () => undefined,
    onSave: () => undefined,
    ...extra,
  };
}

/** The wheel is 100 px wide at (0, 0) so a point maps to a hue by its angle from the top. */
const sizeBox = (el: HTMLElement, size: number) => {
  el.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: size, bottom: size, width: size, height: size, toJSON: () => ({}) });
};

describe('colour wheel', () => {
  it('changes the hue with the arrow keys and says it in words', async () => {
    const onColourChange = vi.fn();
    const onHexChange = vi.fn();
    render(<ChangeLookModal {...base({ onColourChange, onHexChange })} />);
    const wheel = screen.getByRole('slider', { name: 'Hue and saturation' });
    expect(wheel).toHaveAttribute('aria-valuemin', '0');
    expect(wheel).toHaveAttribute('aria-valuemax', '360');
    expect(wheel).toHaveAttribute('aria-valuenow', '0');
    expect(wheel).toHaveAttribute('aria-valuetext', 'Hue 0 degrees, saturation 100 percent, #FF0000');
    wheel.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(wheel).toHaveAttribute('aria-valuenow', '5');
    expect(wheel).toHaveAttribute('aria-valuetext', expect.stringContaining('Hue 5 degrees'));
    expect(onColourChange).toHaveBeenLastCalledWith(expect.stringMatching(/^#[0-9A-F]{6}$/), expect.objectContaining({ hue: 5 }));
    expect(onHexChange).toHaveBeenCalledOnce();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(wheel).toHaveAttribute('aria-valuenow', '355');
  });

  it('changes the saturation with Shift and the lightness with Page Up', async () => {
    render(<ChangeLookModal {...base({ onColourChange: () => undefined })} />);
    const wheel = screen.getByRole('slider', { name: 'Hue and saturation' });
    wheel.focus();
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(wheel).toHaveAttribute('aria-valuetext', expect.stringContaining('saturation 95 percent'));
    await userEvent.keyboard('{PageUp}');
    expect(screen.getByRole('slider', { name: 'Lightness' })).toHaveValue('55');
  });

  it('picks hue and saturation by dragging, and stops when the pointer is released', () => {
    const onColourChange = vi.fn();
    render(<ChangeLookModal {...base({ onColourChange })} />);
    const wheel = screen.getByRole('slider', { name: 'Hue and saturation' });
    sizeBox(wheel, 100);
    // Right of the centre, half way out: hue 90, saturation 50.
    fireEvent.pointerDown(wheel, { clientX: 75, clientY: 50, pointerId: 1 });
    expect(wheel).toHaveAttribute('aria-valuenow', '90');
    expect(wheel).toHaveAttribute('aria-valuetext', expect.stringContaining('saturation 50 percent'));
    // Below the centre, at the edge: hue 180, saturation 100.
    fireEvent.pointerMove(wheel, { clientX: 50, clientY: 100, pointerId: 1 });
    expect(wheel).toHaveAttribute('aria-valuenow', '180');
    fireEvent.pointerUp(wheel, { pointerId: 1 });
    fireEvent.pointerMove(wheel, { clientX: 0, clientY: 50, pointerId: 1 });
    expect(wheel).toHaveAttribute('aria-valuenow', '180');
    expect(onColourChange).toHaveBeenCalledTimes(2);
  });

  it('stays controlled when a wheel is given, and the slider changes the lightness', () => {
    const onChange = vi.fn();
    const onLightnessChange = vi.fn();
    render(<ChangeLookModal {...base({ hex: '#60A5FA', wheel: { hue: 217, saturation: 70, lightness: 68, onChange, onLightnessChange } })} />);
    const wheel = screen.getByRole('slider', { name: 'Hue and saturation' });
    wheel.focus();
    fireEvent.keyDown(wheel, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith({ hue: 222, saturation: 70, lightness: 68 });
    expect(wheel).toHaveAttribute('aria-valuenow', '217');
    fireEvent.change(screen.getByRole('slider', { name: 'Lightness' }), { target: { value: '40' } });
    expect(onLightnessChange).toHaveBeenCalledWith(40);
  });

  it('follows the colour code field', () => {
    const { rerender } = render(<ChangeLookModal {...base({ onColourChange: () => undefined })} />);
    rerender(<ChangeLookModal {...base({ onColourChange: () => undefined, hex: '#00FF00' })} />);
    expect(screen.getByRole('slider', { name: 'Hue and saturation' })).toHaveAttribute('aria-valuenow', '120');
  });
});

const picture = 'data:image/png;base64,AAAA';

function Crop({ onCropChange }: { onCropChange: (c: unknown) => void }) {
  return <ChangeLookModal {...base({ tab: 'picture', hasPicture: true, value: { picture }, crop: { src: picture, zoom: 2, imageWidth: 200, imageHeight: 200, onCropChange } })} />;
}

describe('crop frame', () => {
  it('pans with arrow keys, stays inside the picture and reports the crop', async () => {
    const onCropChange = vi.fn();
    render(<Crop onCropChange={onCropChange} />);
    const frame = screen.getByRole('group', { name: 'Crop the picture' });
    expect(frame).toHaveAttribute('tabindex', '0');
    frame.focus();
    await userEvent.keyboard('{ArrowRight}');
    const first = onCropChange.mock.calls[0]![0] as { zoom: number; x: number; y: number };
    expect(first.zoom).toBe(2);
    expect(first.x).toBeLessThan(0.5);
    expect(first.y).toBe(0.5);
    for (let i = 0; i < 40; i++) await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    const last = onCropChange.mock.calls.at(-1)![0] as { x: number };
    expect(last.x).toBeCloseTo(0.25);
    const img = frame.querySelector('img')!;
    expect(parseFloat(img.style.left)).toBeCloseTo(0);
  });

  it('pans by dragging and clamps so the picture covers the frame', () => {
    const onCropChange = vi.fn();
    render(<Crop onCropChange={onCropChange} />);
    const frame = screen.getByRole('group', { name: 'Crop the picture' });
    sizeBox(frame, 100);
    fireEvent.pointerDown(frame, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(frame, { clientX: 60, clientY: 40, pointerId: 1 });
    // 10 px right and 10 px up is 0.1 of the frame; the window is half the picture, so it moves 0.05 left and 0.05 down.
    expect(onCropChange.mock.calls.at(-1)![0]).toEqual({ zoom: 2, x: expect.closeTo(0.45), y: expect.closeTo(0.55) });
    fireEvent.pointerMove(frame, { clientX: 5000, clientY: 5000, pointerId: 1 });
    expect(onCropChange.mock.calls.at(-1)![0]).toEqual({ zoom: 2, x: 0.25, y: 0.25 });
    fireEvent.pointerUp(frame, { pointerId: 1 });
    fireEvent.pointerMove(frame, { clientX: 0, clientY: 0, pointerId: 1 });
    expect(onCropChange).toHaveBeenCalledTimes(2);
  });

  it('zooms with plus and minus and with the Zoom slider', async () => {
    const onCropChange = vi.fn();
    const onZoomChange = vi.fn();
    render(<ChangeLookModal {...base({ tab: 'picture', hasPicture: true, value: { picture }, crop: { src: picture, zoom: 2, imageWidth: 200, imageHeight: 200, onCropChange, onZoomChange } })} />);
    const frame = screen.getByRole('group', { name: 'Crop the picture' });
    frame.focus();
    await userEvent.keyboard('+');
    expect(onZoomChange).toHaveBeenLastCalledWith(expect.closeTo(2.1));
    const slider = screen.getByRole('slider', { name: 'Zoom' });
    expect(slider).toHaveAttribute('aria-valuetext', '2.1x');
    fireEvent.change(slider, { target: { value: '1' } });
    expect(onCropChange.mock.calls.at(-1)![0]).toEqual({ zoom: 1, x: 0.5, y: 0.5 });
    expect(slider).toHaveAttribute('aria-valuetext', '1.0x');
    fireEvent.change(slider, { target: { value: '9' } });
    expect(slider).toHaveValue('3');
  });
});

describe('icon picker', () => {
  function Picker({ onIconChange }: { onIconChange: (n: string) => void }) {
    const [value, setValue] = useState<LookValue>({ look: 'blue', icon: 'wrench' });
    const [query, setQuery] = useState('');
    return (
      <ChangeLookModal
        {...base({
          tab: 'icon',
          value,
          onChange: setValue,
          onIconChange,
          icons: { suggested: ['wrench', 'code'], all: [...lookIconNames] },
          renderIcon: (name, size) => <LookIcon name={name} size={size} />,
          iconSearch: searchLookIcons,
          iconQuery: query,
          onIconQueryChange: setQuery,
        })}
      />
    );
  }

  it('offers the whole set in chunks and finds icons by search', async () => {
    const onIconChange = vi.fn();
    render(<Picker onIconChange={onIconChange} />);
    const all = screen.getByRole('radiogroup', { name: 'All icons' });
    expect(all.querySelectorAll('[role="radio"]').length).toBe(160);
    const total = lookIconNames.length;
    expect(total).toBe(2047);
    // Scrolling near the end draws more.
    Object.defineProperty(all, 'clientHeight', { value: 100 });
    Object.defineProperty(all, 'scrollHeight', { value: 1000 });
    all.scrollTop = 950;
    fireEvent.scroll(all);
    expect(all.querySelectorAll('[role="radio"]').length).toBe(320);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search icons' }), 'legal');
    const found = screen.getByRole('radiogroup', { name: 'All icons' });
    expect(found.querySelectorAll('[role="radio"]').length).toBeGreaterThan(2);
    expect(found.querySelector('[role="radio"]')).toHaveAttribute('aria-label', 'scale');
    await userEvent.click(screen.getByRole('radio', { name: 'gavel' }));
    expect(onIconChange).toHaveBeenCalledWith('gavel');
    expect(screen.getByRole('radio', { name: 'gavel' })).toHaveAttribute('aria-checked', 'true');
  });

  it('jumps to the last icon with End and draws it', async () => {
    render(<Picker onIconChange={() => undefined} />);
    const first = screen.getAllByRole('radio', { name: 'a-arrow-down' })[0]!;
    first.focus();
    await userEvent.keyboard('{End}');
    const last = lookIconNames.at(-1)!;
    expect(screen.getByRole('radio', { name: last })).toHaveFocus();
  });

  it('draws a picked icon that the package core does not have in the preview', () => {
    render(<Picker onIconChange={() => undefined} />);
    const preview = screen.getByRole('region', { name: 'Preview' });
    expect(preview.querySelector('.ds-avatar svg.ds-icon--grid-24')).not.toBeNull();
  });
});
