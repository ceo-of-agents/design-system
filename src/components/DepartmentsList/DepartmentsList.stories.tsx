import type { Meta, StoryObj } from '@storybook/react';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { DepartmentsSection, TipBox } from './DepartmentsList';

const meta: Meta<typeof DepartmentsSection> = {
  title: 'Organisms/Departments list',
  tags: ['autodocs'],
  component: DepartmentsSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The Departments section of the side panel (panel section with a count and an "Open org chart" button, then department rows) and the tip box under it: a plain section with a static header, the tip as one link-styled button, and "Got it" and "Next tip" actions.',
      },
    },
  },
  decorators: [
    (Story) => (
      <aside aria-label="Side panel" style={{ width: 'var(--size-panel-side)', display: 'flex', flexDirection: 'column', gap: 'var(--space-24)' }}>
        <Story />
      </aside>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof DepartmentsSection>;

const row = (name: string, role: string, look: 'blue' | 'pink' | 'moss', working = false) => (
  <DepartmentRow
    name={name}
    role={role}
    avatar={{ look }}
    working={working}
    workingLabel="Working"
    scheduleLabel={`Scheduled: ${name}`}
    onSchedule={() => {}}
    skillsLabel={`Skills: ${name}`}
    onSkills={() => {}}
    chatLabel={`Chat: ${name}`}
    onChat={() => {}}
  />
);

export const WithTip: Story = {
  render: () => (
    <>
      <DepartmentsSection title="Departments" count={3} orgChartLabel="Open org chart" emptyText="No departments yet.">
        <DepartmentList label="Departments">
          {row('Sam', 'Engineering', 'blue', true)}
          {row('Lee', 'Design', 'pink')}
          {row('Alex', 'Legal', 'moss')}
        </DepartmentList>
      </DepartmentsSection>
      <TipBox
        heading="Tip"
        text="Ask for a summary of what changed this week"
        tooltip="Put this phrase in the message box: Ask for a summary of what changed this week"
        gotItLabel="Got it"
        nextLabel="Next tip"
      />
    </>
  ),
};

export const Empty: Story = {
  render: () => <DepartmentsSection title="Departments" count={0} orgChartLabel="Open org chart" emptyText="No departments yet." />,
};

export const FileUnreadable: Story = {
  name: 'File could not be read',
  render: () => <DepartmentsSection title="Departments" orgChartLabel="Open org chart" emptyText="org.yaml could not be read." />,
};

export const SingleTip: Story = {
  name: 'Tip, one tip only',
  render: () => (
    <TipBox heading="Tip" text="Ask for a weekly brief" tooltip="Put this phrase in the message box: Ask for a weekly brief" gotItLabel="Got it" />
  ),
};
