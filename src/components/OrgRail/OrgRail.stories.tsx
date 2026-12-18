import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import logoMark from '../../../assets/logo-mark.svg?raw';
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

// The real flat app mark (assets/logo-mark.svg): it sits on the rail background, with no filled tile behind it.
const mark = <img src={`data:image/svg+xml;utf8,${encodeURIComponent(logoMark)}`} width={32} height={32} alt="" />;

function Demo({ list = orgs, ...rest }: { list?: RailOrg[]; skillsAttention?: number; noOrgOpen?: boolean }) {
  const [active, setActive] = useState('acme');
  const [skills, setSkills] = useState(false);
  return (
    <div style={{ height: 'var(--size-viewport)', maxHeight: '100vh' }}>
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
