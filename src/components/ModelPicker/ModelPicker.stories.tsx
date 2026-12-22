import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { SettingsGroup, SettingsRow } from '../SettingsRow/SettingsRow';
import { ModelPicker } from './ModelPicker';
import type { EffortOption, ModelOption, ModelPickerLabels, ModelPickerProps } from './ModelPicker';

const labels: ModelPickerLabels = {
  trigger: (model, effort) => (effort ? `Model and effort for this chat: ${model}, ${effort}` : `Model for this chat: ${model}`),
  modelGroup: 'Model',
  effort: 'Effort',
  more: 'More models',
  orgDefault: 'Org default',
  effortDefault: 'Default',
  outside: 'Not in the current list',
  loading: 'Loading models…',
  failed: 'The model list could not be read. Each name uses its newest version.',
  retry: 'Try again',
  changed: (model, effort) => `${[model, effort].filter(Boolean).join(', ')}. Applies from your next message`,
};

const models: ModelOption[] = [
  { id: 'a', name: 'Model A 2', description: 'For your toughest challenges' },
  { id: 'b', name: 'Model B 2', description: 'For complex work and everyday tasks', isDefault: true },
  { id: 'c', name: 'Model C 2', description: 'Most efficient for simpler tasks' },
  { id: 'd', name: 'Model D 2', description: 'Fastest for quick answers' },
  { id: 'a1', name: 'Model A 1', description: 'The earlier version of Model A', more: true },
  { id: 'b1', name: 'Model B 1', description: 'The earlier version of Model B', more: true },
  { id: 'c1', name: 'Model C 1', more: true },
];

const efforts: EffortOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium', isDefault: true },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra high' },
  { value: 'max', label: 'Max' },
];

type DemoProps = Partial<ModelPickerProps> & {
  /** Opens this submenu row once the menu is up. */
  openRow?: 'effort' | 'more';
};

function Demo({ openRow, ...props }: DemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(props.value);
  const [effort, setEffort] = useState(props.effort);
  const [status, setStatus] = useState(props.status);
  useEffect(() => {
    if (!openRow) return undefined;
    const timer = setTimeout(() => document.querySelector<HTMLElement>(`[data-item-id="${openRow}"]`)?.click(), 100);
    return () => clearTimeout(timer);
  }, [openRow]);
  return (
    <div ref={ref} style={{ display: 'contents' }}>
      <ModelPicker
        models={models}
        efforts={efforts}
        labels={labels}
        {...props}
        value={value}
        effort={effort}
        status={status}
        onModelChange={setValue}
        onEffortChange={setEffort}
        onRetry={() => setStatus('loading')}
      />
    </div>
  );
}

/** A window-high page with the trigger where a composer footer keeps it. */
const page = (justify: CSSProperties['justifyContent'] = 'flex-end', align: CSSProperties['alignItems'] = 'flex-end'): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'flex',
  justifyContent: justify,
  alignItems: align,
  height: 'var(--size-viewport)',
  padding: 'var(--space-16)',
});

const meta: Meta<typeof ModelPicker> = {
  title: 'Molecules/ModelPicker',
  component: ModelPicker,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'One control for the model and its effort level. The trigger is a quiet `sm` button (the model in `text.primary`, cut with an ellipsis and a tooltip; the effort in `text.muted`, never cut; 200 px at most). Its menu opens above, end aligned, with the models as radio items, an Effort submenu and a More models submenu. Every string comes from `labels`, and names and descriptions are shown as given. `variant="field"` is the same picker at the width of a setting control, without the Effort row.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ModelPicker>;

const story = (name: string, props: DemoProps, style: CSSProperties = page()): Story => ({
  name,
  render: () => (
    <div style={style}>
      <Demo {...props} />
    </div>
  ),
});

export const Closed: Story = story('Closed', {});
export const Full: Story = story('Open: descriptions and More models', { defaultOpen: true });
export const EffortSubmenu: Story = story('Effort submenu', { defaultOpen: true, openRow: 'effort' });
export const MoreSubmenu: Story = story('More models submenu', { defaultOpen: true, openRow: 'more' });
export const NoDescriptions: Story = story('Without descriptions', { defaultOpen: true, models: models.map((m) => ({ ...m, description: undefined })) });
export const NoSplit: Story = story('Without a More models split', { defaultOpen: true, models: models.map((m) => ({ ...m, more: undefined })) });
export const NoEffort: Story = story('Model without effort', { defaultOpen: true, value: 'd', efforts: [] });
export const Loading: Story = story('Loading', { defaultOpen: true, status: 'loading' });
export const Failed: Story = story('List could not be read', {
  defaultOpen: true,
  status: 'failed',
  models: ['A', 'B', 'C'].map((letter, index) => ({ id: letter, name: `Model ${letter}`, isDefault: index === 1 })),
});
export const Outside: Story = story('Model outside the list', { defaultOpen: true, value: 'x', models: [...models, { id: 'x', name: 'Model X 0', outside: true }] });
export const CurrentUnderMore: Story = story('Current model under More models', { defaultOpen: true, value: 'a1', openRow: 'more' });

const longModels: ModelOption[] = [
  {
    id: 'long',
    name: 'Model A 2 with a very long name that goes on for a while and then some more words',
    description: 'A description long enough to wrap to a second line and then to be cut, because two lines are the most it takes here.',
    isDefault: true,
  },
  ...models.slice(2),
  { id: 'long-more', name: 'Model B 1 with another very long name that cannot fit on one line', more: true },
];
export const LongNames: Story = story('Long names', { defaultOpen: true, models: longModels });
export const LongNameTrigger: Story = story('Long name in the trigger', { models: longModels, effort: 'xhigh' });
export const LongNameUnderMore: Story = story('Long name under More models', { defaultOpen: true, models: longModels, value: 'long-more' });
export const ManyModels: Story = story('Long list scrolls', {
  defaultOpen: true,
  models: Array.from({ length: 16 }, (_, i) => ({ id: `m${i}`, name: `Model ${i + 1}`, description: 'For everyday work', isDefault: i === 0 })),
});
export const Disabled: Story = story('Disabled (handing over)', { disabled: true });

export const Field: Story = {
  name: 'Field in a settings row',
  render: () => (
    <div style={{ minHeight: 'var(--size-viewport)', maxWidth: 'var(--size-settings-content)', margin: '0 auto', padding: 'var(--space-24)' }}>
      <SettingsGroup title="Models">
        <SettingsRow label="Default chief of staff model" note="Used for new chats.">
          {({ 'aria-describedby': describedBy }) => (
            <Demo variant="field" aria-describedby={describedBy} labels={{ ...labels, trigger: (model) => `Default chief of staff model: ${model}` }} />
          )}
        </SettingsRow>
      </SettingsGroup>
    </div>
  ),
};

export const ClippingContainer: Story = {
  name: 'Inside a clipping container',
  render: () => (
    <div style={page('center', 'flex-end')}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          width: 'var(--size-popover)',
          padding: 'var(--space-8)',
          overflow: 'hidden',
          transform: 'translateZ(0)',
          border: 'var(--border-width-hairline) solid var(--color-border-edge)',
        }}
      >
        <Demo defaultOpen />
      </div>
    </div>
  ),
};

export const InDialog: Story = {
  name: 'Inside a dialog',
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div style={page('center', 'center')}>
        <Button onClick={() => setOpen(true)}>Open dialog</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="New chat" closeLabel="Close">
          <Demo defaultOpen openRow="effort" />
        </Dialog>
      </div>
    );
  },
};

export const EdgeTopStart: Story = story('Window edge: top left', { defaultOpen: true, openRow: 'effort' }, page('flex-start', 'flex-start'));
export const EdgeTopEnd: Story = story('Window edge: top right', { defaultOpen: true, openRow: 'more' }, page('flex-end', 'flex-start'));
export const EdgeBottomStart: Story = story('Window edge: bottom left', { defaultOpen: true, openRow: 'more' }, page('flex-start', 'flex-end'));
export const EdgeBottomEnd: Story = story('Window edge: bottom right', { defaultOpen: true, openRow: 'effort' }, page('flex-end', 'flex-end'));

export const ReducedMotion: Story = {
  ...story('Reduced motion (turn it on in the system settings)', { defaultOpen: true, status: 'loading' }),
};
