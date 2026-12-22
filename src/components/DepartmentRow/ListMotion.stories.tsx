import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { DispatchList, HelpersBlock } from '../DispatchIndicator/DispatchIndicator';
import type { DispatchItem } from '../DispatchIndicator/DispatchIndicator';
import { DepartmentList, DepartmentRow } from './DepartmentRow';
import { useCalmRemoval } from './useCalmRemoval';

const meta: Meta = {
  title: 'Molecules/List motion',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'How lines come and go (`useListMotion`, `useCalmRemoval`, `HelpersBlock` `open`). One line is one movement of its own space: rows above stay still and everything below follows. A change during a movement waits or turns round, it never restarts. With `useCalmRemoval`, lines that end by themselves wait while the pointer or the focus is over them, and a burst goes in groups.',
      },
    },
  },
};
export default meta;
type Story = StoryObj;

const task = (id: number): DispatchItem => ({ id: String(id), state: 'working', stateLabel: 'Working', description: `Sample task ${id}`, time: '2 min' });

function Demo({ calm }: { calm: boolean }) {
  const [tasks, setTasks] = useState<number[]>([1]);
  const next = useRef(2);
  const gate = useCalmRemoval(tasks, String);
  const shown = calm ? gate.items : tasks;
  const add = (count: number) => setTasks((all) => [...all, ...Array.from({ length: count }, () => next.current++)]);
  // Five tasks that end within one second.
  const burst = () => tasks.slice(0, 5).forEach((id, i) => setTimeout(() => setTasks((all) => all.filter((other) => other !== id)), i * 200));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-16)', width: 'var(--size-popover)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-8)' }}>
        <Button size="sm" variant="quiet" onClick={() => add(1)}>Start a task</Button>
        <Button size="sm" variant="quiet" onClick={() => add(5)}>Start five</Button>
        <Button size="sm" variant="quiet" onClick={() => setTasks((all) => all.slice(1))}>End one</Button>
        <Button size="sm" variant="quiet" onClick={burst}>End five in a second</Button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-32)' }}>
        <HelpersBlock open={shown.length > 0} label="Helpers of Robin" head="Robin: helpers working" listLabel="Helpers" items={shown.slice(0, 1).map(task)} />
        <div ref={gate.ref}>
          <DepartmentList label="Departments">
            <DepartmentRow key="sam" name="Sam" role="Engineering" />
            {shown.length > 0 ? (
              <li key="tasks">
                <DispatchList label="Tasks of Sam" items={shown.map(task)} />
              </li>
            ) : null}
            <DepartmentRow key="robin" name="Robin" role="Research" />
            <DepartmentRow key="alex" name="Alex" role="Design" />
          </DepartmentList>
        </div>
      </div>
    </div>
  );
}

/** Every change reaches the list at once: single lines and bursts. */
export const SingleAndBurst: Story = { render: () => <Demo calm={false} /> };

/** The same behind `useCalmRemoval`: keep the pointer over the list, or end five tasks within a second. */
export const CalmRemoval: Story = { render: () => <Demo calm /> };
