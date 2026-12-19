import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { OrgRail } from './OrgRail';
import type { RailOrg } from './OrgRail';

const meta: Meta<typeof OrgRail> = {
  title: 'Organisms/OrgRail',
  tags: ['autodocs'],
  component: OrgRail,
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
      />
    </div>
  );
}

export const Default: Story = { render: () => <Demo skillsAttention={2} /> };

export const NothingOpen: Story = { render: () => <Demo list={[{ id: 'acme', name: 'Acme' }]} noOrgOpen /> };

/** Four orgs fit: no fade at the bottom edge. */
export const FewOrgs: Story = { render: () => <Demo list={orgs.slice(0, 4)} skillsAttention={1} /> };

/** The foot at 2x: Skills, divider, app identity, Settings. */
export const Foot: Story = {
  parameters: { docs: { description: { story: 'The foot: space.16 between the app identity button and Settings.' } } },
  render: () => (
    <div style={{ zoom: 2 }}>
      <Demo list={orgs.slice(0, 2)} skillsAttention={2} />
    </div>
  ),
};

/** Many orgs overflow the list: it scrolls under the bottom fade. */
export const ManyOrgs: Story = {
  render: () => (
    <Demo
      list={Array.from({ length: 14 }, (_, i) => ({ id: `org-${i}`, name: `Org ${i + 1}`, waiting: i % 4 === 0 ? i : undefined }))}
    />
  ),
};

/** Select another org: the marker bar slides from the old tile to the new one (instant under reduced motion). */
export const MarkerSlides: Story = {
  parameters: { docs: { description: { story: 'Click another org: the single marker bar slides along the 48 px tile pitch. It is placed from the active index and tokens, never measured.' } } },
  render: () => <Demo list={orgs.slice(0, 4)} />,
};
