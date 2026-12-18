import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { ChangeLookModal } from './ChangeLookModal';
import type { ChangeLookLabels, ChangeLookModalProps, LookTabId, LookValue } from './ChangeLookModal';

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
  contrast: 'Icon contrast 7.0:1',
  privacy: 'This picture is saved in the org folder and sent with it, so anyone with access to the org’s repository can see it.',
  dropHere: 'Drop a picture here',
  choosePicture: 'Choose a picture',
  usePicture: 'Use this picture',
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
  cropFrame: 'Crop the picture',
  cropHint: 'Drag to move. Arrow keys move, plus and minus zoom.',
  zoom: 'Zoom',
  smallPicture: 'Small picture: it may look blurry.',
  confusing: 'Close to a colour the app uses for the chief of staff. It may be confusing.',
};

const picture = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><rect width='240' height='240' fill='%23556'/><circle cx='120' cy='100' r='50' fill='%23aab'/><rect x='50' y='160' width='140' height='80' rx='40' fill='%23aab'/></svg>";

const meta: Meta<typeof ChangeLookModal> = {
  title: 'Organisms/ChangeLookModal',
  tags: ['autodocs'],
  component: ChangeLookModal,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Change the look of a department, person or chief of staff. A live preview at the real sizes sits beside three tabs: Icon, Colour and Picture. Save is explicit and is the one primary; it stays disabled until there is a change and the colour code is valid. The colour wheel, the lightness slider and the picture crop are not part of this component yet.',
      },
    },
  },
  args: { labels, inline: true, open: true, name: 'Research', onClose: () => undefined, onSave: () => undefined },
};
export default meta;
type Story = StoryObj<typeof ChangeLookModal>;

function Demo(args: ChangeLookModalProps) {
  const [value, setValue] = useState<LookValue>(args.value ?? { look: 'blue', icon: 'chat' });
  const [tab, setTab] = useState<LookTabId>(args.tab ?? 'icon');
  const [query, setQuery] = useState('');
  const [hex, setHex] = useState('#60A5FA');
  return (
    <ChangeLookModal
      {...args}
      value={value}
      onChange={setValue}
      tab={tab}
      onTabChange={setTab}
      icons={{ suggested: ['chat', 'terminal'], all: ['chat', 'clock', 'terminal', 'skills', 'settings', 'sync', 'image', 'org-chart', 'reply', 'info'] }}
      iconQuery={query}
      onIconQueryChange={setQuery}
      hex={hex}
      onHexChange={setHex}
      canSave
    />
  );
}

function Static(args: ChangeLookModalProps) {
  const [lightness, setLightness] = useState(args.wheel?.lightness ?? 60);
  const [zoom, setZoom] = useState(args.crop?.zoom ?? 1.5);
  return (
    <Demo
      {...args}
      wheel={args.wheel ? { ...args.wheel, lightness, onLightnessChange: setLightness } : undefined}
      crop={args.crop ? { ...args.crop, zoom, zoomText: `${zoom.toFixed(1)}x`, onZoomChange: setZoom } : undefined}
    />
  );
}
const renderStatic = (args: ChangeLookModalProps) => <Static {...args} />;
const render = (args: ChangeLookModalProps) => <Demo {...args} />;

export const IconTab: Story = { render, args: { tab: 'icon' } };
export const ColourTab: Story = { render, args: { tab: 'colour', value: { look: 'moss', icon: 'chat' } } };
export const ColourCodeError: Story = { render, args: { tab: 'colour', hexInvalid: true } };
export const PictureTab: Story = { render, args: { tab: 'picture' } };
export const PictureError: Story = { render, args: { tab: 'picture', pictureError: 'This picture is over 10 MB. Choose a smaller one.' } };
export const Conflict: Story = { render, args: { conflict: true } };
export const SaveFailed: Story = { render, args: { saveError: 'The look could not be saved in the org folder.' } };
export const Saving: Story = { render, args: { saving: true } };
export const LoadingIcons: Story = { render, args: { iconsLoading: true } };
export const ColourCustom: Story = {
  name: 'Colour tab, custom colour',
  render: renderStatic,
  args: { tab: 'colour', value: { color: '#60A5FA', icon: 'chat' }, wheel: { hue: 217, saturation: 70, lightness: 68 } },
};
export const PictureCrop: Story = {
  name: 'Picture tab, crop frame',
  render: renderStatic,
  args: { tab: 'picture', hasPicture: true, value: { look: 'blue', picture }, crop: { src: picture, zoom: 1.5, zoomText: '1.5x' } },
};
export const PictureCropCircleSmall: Story = {
  name: 'Picture tab, circle and small picture',
  render: renderStatic,
  args: { tab: 'picture', kind: 'person', hasPicture: true, value: { picture }, crop: { src: picture, zoom: 1, zoomText: '1.0x', circle: true, small: true } },
};
