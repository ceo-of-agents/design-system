import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { Dialog } from '../Dialog/Dialog';
import { Menu } from '../Menu/Menu';
import { PanelSection } from '../PanelSection/PanelSection';
import { StateGrid } from '../_internal/controls-story-kit';
import { Tooltip } from './Tooltip';
import type { TooltipPlacement } from './Tooltip';

const meta: Meta<typeof Tooltip> = {
  title: 'Components/Tooltip',
  tags: ['autodocs'],
  component: Tooltip,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Describes its trigger on hover and keyboard focus after a short delay (the base duration token). Escape or leaving hides it. It is an overlay, so it is the one atom that casts a shadow (`shadow.sm`, radius `sm`). It is shown in the top layer (popover API), so containers and dialogs never clip it; it flips when there is no room, stays inside the window and follows its trigger.',
      },
    },
  },
  args: { content: 'Archive this thread', placement: 'top', shortcut: 'Cmd+E' },
  argTypes: {
    placement: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] },
    children: { control: false },
  },
};
export default meta;
type Story = StoryObj<typeof Tooltip>;

export const Playground: Story = {
  render: (args) => (
    <div style={{ padding: 'var(--space-72)' }}>
      <Tooltip {...args}>
        <Button>Archive</Button>
      </Tooltip>
    </div>
  ),
};

const placements: TooltipPlacement[] = ['top', 'bottom', 'left', 'right'];

function Grid() {
  return (
    <StateGrid
      states={['without shortcut', 'with shortcut'] as const}
      rows={placements.map((placement) => ({
        label: placement,
        render: (s: string) => (
          <div style={{ padding: 'var(--space-56) var(--space-96)' }}>
            <Tooltip forceOpen placement={placement} content="Archive this thread" shortcut={s === 'with shortcut' ? 'Cmd+E' : undefined}>
              <Button>Archive</Button>
            </Tooltip>
          </div>
        ),
      }))}
    />
  );
}

export const StateGridStory: Story = { name: 'Placement grid (forced open)', render: () => <Grid /> };

const box: CSSProperties = {
  width: 'var(--size-popover)',
  padding: 'var(--space-8)',
  overflow: 'hidden',
  border: 'var(--border-width-hairline) solid var(--color-border-separator)',
};

export const ClippingAncestors: Story = {
  name: 'Inside clipping containers',
  parameters: {
    docs: { description: { story: 'A truncated row under a section heading, and a trigger in a transformed box that clips overflow. The tooltip is shown in the top layer, so neither clips it.' } },
  },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--space-56)', padding: 'var(--space-72)' }}>
      <div style={box}>
        <PanelSection title="Departments">
          <DepartmentList label="Departments">
            <DepartmentRow name="Quinn the very long department name" role="Customer Operations" scheduleLabel="Scheduled: Quinn" onSchedule={() => {}} skillsLabel="Skills: Quinn" onSkills={() => {}} chatLabel="Chat: Quinn" onChat={() => {}} />
            <DepartmentRow name="Sam" role="Engineering" scheduleLabel="Scheduled: Sam" onSchedule={() => {}} skillsLabel="Skills: Sam" onSkills={() => {}} chatLabel="Chat: Sam" onChat={() => {}} />
          </DepartmentList>
        </PanelSection>
      </div>
      <div style={{ ...box, transform: 'translateX(var(--space-24))' }}>
        <Tooltip content="Archive this thread">
          <Button>Archive</Button>
        </Tooltip>
      </div>
    </div>
  ),
};

function InDialogDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ padding: 'var(--space-72)' }}>
      <Button onClick={() => setOpen(true)}>Open the dialog</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Archive the thread" closeLabel="Close">
        <Tooltip content="Archived threads stay searchable" describes>
          <Button>What happens?</Button>
        </Tooltip>
      </Dialog>
    </div>
  );
}

export const InDialog: Story = { name: 'Inside a dialog', render: () => <InDialogDemo /> };

const corners: Array<{ label: string; placement: TooltipPlacement; style: CSSProperties }> = [
  { label: 'Top left', placement: 'top', style: { top: 0, left: 0 } },
  { label: 'Top right', placement: 'right', style: { top: 0, right: 0 } },
  { label: 'Bottom left', placement: 'left', style: { bottom: 0, left: 0 } },
  { label: 'Bottom right', placement: 'bottom', style: { bottom: 0, right: 0 } },
];

export const WindowEdges: Story = {
  name: 'At the window edges (flips)',
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '320px' } } },
  render: () => (
    <>
      {corners.map((corner) => (
        <div key={corner.label} style={{ position: 'fixed', ...corner.style }}>
          <Tooltip placement={corner.placement} content="Archive this thread">
            <Button>{corner.label}</Button>
          </Tooltip>
        </div>
      ))}
    </>
  ),
};

/** A context menu on a trigger with a tooltip: while the menu is open the tooltip stays closed. */
export const WithContextMenu: Story = {
  render: () => (
    <div style={{ padding: 'var(--space-72)' }}>
      <Tooltip content="Right click for actions" placement="bottom">
        <Menu
          contextMenu
          label="Skill actions"
          items={[
            { id: 'open', label: 'Open' },
            { id: 'all', label: 'Open the skills of a role with a very long name that has to wrap onto a second line and is then cut' },
          ]}
          trigger={<Button>code-review</Button>}
        />
      </Tooltip>
    </div>
  ),
};
