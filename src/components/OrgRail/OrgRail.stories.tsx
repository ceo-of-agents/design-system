import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { OrgRail } from './OrgRail';
import type { RailOrg } from './OrgRail';

const meta: Meta<typeof OrgRail> = {
  title: 'Organisms/OrgRail',
  tags: ['autodocs'],
  component: OrgRail,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The org rail: the "My orgs" list, the add tile and the foot (Skills, app identity, Settings). Monochrome until an org needs you or works. The list scrolls under a fade; title, add tile and foot stay. The tile menu opens on right click, the Menu key and Shift+F10.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof OrgRail>;

const orgs: RailOrg[] = [
  { id: 'acme', name: 'Acme', active: true, waiting: 3, working: 2 },
  { id: 'northwind', name: 'Northwind', needsInput: 1, waiting: 1, hasIcon: true },
  { id: 'globex', name: 'Globex', working: 1 },
  { id: 'initech', name: 'Initech' },
  { id: 'umbrella', name: 'Umbrella', unavailable: true },
];

const mark = <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="currentColor" /></svg>;

function Demo({ list = orgs, ...rest }: { list?: RailOrg[]; skillsAttention?: number; noOrgOpen?: boolean }) {
  const [active, setActive] = useState('acme');
  const [skills, setSkills] = useState(false);
  return (
    <div style={{ height: 640 }}>
      <OrgRail
        {...rest}
        orgs={list.map((o) => ({ ...o, active: o.id === active }))}
        onSelectOrg={setActive}
        skillsOpen={skills}
        onToggleSkills={() => setSkills((v) => !v)}
        appMark={mark}
      />
    </div>
  );
}

export const Default: Story = { render: () => <Demo skillsAttention={2} /> };

export const NothingOpen: Story = { render: () => <Demo list={[{ id: 'acme', name: 'Acme' }]} noOrgOpen /> };

export const ManyOrgs: Story = {
  render: () => (
    <Demo
      list={Array.from({ length: 14 }, (_, i) => ({ id: `org-${i}`, name: `Org ${i + 1}`, waiting: i % 4 === 0 ? i : undefined }))}
    />
  ),
};
