import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import { ScheduledDetail } from '../ScheduledDetail/ScheduledDetail';
import { Select } from '../Select/Select';
import type { StatusTone } from '../StatusMark/StatusMark';
import { ScheduledArea } from './ScheduledArea';
import type { ScheduledAreaProps } from './ScheduledArea';
import { ScheduledGroup } from './ScheduledGroup';
import { ScheduledRow } from './ScheduledRow';
import type { ScheduledRowProps } from './ScheduledRow';

const meta: Meta<typeof ScheduledArea> = {
  title: 'Organisms/ScheduledArea',
  tags: ['autodocs'],
  component: ScheduledArea,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The scheduled tasks, in the main column beside the side panel: a region, not a dialog. Head, groups of rows, a last quiet line, or a detail in place of the list. Every optional part leaves nothing behind when absent. It follows its own width: under 560 px the result of a row takes its own line. One filled button: `newMenu`, or the action of the empty state.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ScheduledArea>;

const noop = () => undefined;

const Frame = ({ width, ...props }: Partial<ScheduledAreaProps> & { width?: string }) => (
  <div style={{ display: 'flex', height: 'var(--size-viewport)', width }}>
    <ScheduledArea label="Scheduled" title="Scheduled" backLabel="Back to chat" onBack={noop} {...props} />
  </div>
);

const menu = { label: 'More actions', items: [{ id: 'pause', label: 'Pause' }, { id: 'edit', label: 'Edit' }, { separator: true as const }, { id: 'delete', label: 'Delete', danger: true }] };
const newMenu = {
  label: 'New',
  menuLabel: 'New task',
  items: [
    { id: 'chat', label: 'Ask in chat', description: 'You are asked what is missing' },
    { id: 'form', label: 'Fill in the form', description: 'You choose everything yourself' },
    { separator: true as const },
    { id: 'example', label: 'Start from an example' },
  ],
};

const people = {
  nora: { name: 'Nora', look: 'moss' as const },
  leo: { name: 'Leo', look: 'blue' as const },
  marta: { name: 'Marta', look: 'pink' as const },
  sam: { name: 'Sam', kind: 'cos' as const },
};

function Task({ who, name, frequency, nextRun, status, statusText }: { who: keyof typeof people; name: string; frequency: string; nextRun?: string; status?: ScheduledRowProps['status']; statusText?: string }) {
  return (
    <ScheduledRow
      name={name}
      frequency={frequency}
      nextRun={nextRun}
      status={status}
      statusText={statusText}
      avatar={people[who]}
      more={menu}
      onOpen={noop}
      openLabel={[name, people[who].name, frequency, nextRun, status?.label ?? statusText].filter(Boolean).join(', ')}
    />
  );
}

const done = { tone: 'fine' as const, label: 'Done' };

const on = (
  <ScheduledGroup label="On">
    <Task key="a" who="nora" name="Decisions from the channel" frequency="Every weekday at 08:30" nextRun="Next: tomorrow at 08:30" status={{ tone: 'fine', label: 'Done, 4 lines' }} />
    <Task key="b" who="sam" name="Friday summary" frequency="Every Friday at 16:00" nextRun="Next: Fri 8 May at 16:00" status={done} />
    <Task key="c" who="leo" name="Weekly numbers" frequency="Every Monday at 09:00" nextRun="Next: Mon 11 May at 09:00" status={{ tone: 'action', label: 'Check this' }} />
  </ScheduledGroup>
);
const paused = (
  <ScheduledGroup label="Paused">
    <Task key="a" who="marta" name="Post ideas" frequency="Every Wednesday at 10:00" status={done} />
  </ScheduledGroup>
);

function Ended() {
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  return (
    <ScheduledGroup label="Ended" open={open} onToggle={() => setOpen(!open)} showAll={all ? undefined : { label: 'Show all', onClick: () => setAll(true) }}>
      <Task key="a" who="sam" name="Trial summary" frequency="Once, yesterday at 17:00" status={done} />
      <Task key="b" who="leo" name="Export of the year" frequency="Once, 2 May at 09:00" status={{ tone: 'unknown', label: 'Not confirmed' }} />
      {all ? <Task key="c" who="nora" name="Room booking reminder" frequency="Once, 1 May at 18:00" status={done} /> : null}
    </ScheduledGroup>
  );
}

const link = { label: 'Open on Claude', hint: 'opens in the browser', onClick: noop };

function Others({ initialOpen = true }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <ScheduledGroup label="On this account, not part of this org" count={open ? undefined : 2} open={open} onToggle={() => setOpen(!open)}>
      <ScheduledRow
        key="a"
        name="Morning press review"
        frequency="Every day at 07:30"
        nextRun="Next: tomorrow at 07:30"
        status={{ tone: 'unknown', label: 'Last run on 9 April, later runs not confirmed' }}
        assign={{ label: 'Assign', ariaLabel: 'Assign Morning press review', onClick: noop }}
        more={{ label: 'More actions', items: [{ id: 'open', label: 'Open on Claude' }] }}
      />
      <ScheduledRow key="b" name="Weekly review" chip="Made by Claude" frequency="Every Friday at 18:00" nextRun="Next: Fri 8 May at 18:00" lastRunText="Last run Fri 1 May at 18:00" link={link} />
    </ScheduledGroup>
  );
}

const footer = { text: 'Is one missing?', linkLabel: 'Add it with its link.', onClick: noop };
const head: Partial<ScheduledAreaProps> = {
  accountLine: 'On your Claude account sam@example.com',
  checkedText: 'Checked at 09:12',
  refresh: { label: 'Check again', onClick: noop },
  checksNote: 'The app checks only when you open this org and this page.',
  notes: [
    'Claude runs these tasks, even with this computer off. For the ones of this org, the one in charge explains how they went.',
    'To show this list, Claude reads the names and instructions of all the tasks on your account. The app keeps nothing of those outside this org.',
  ],
};
const filter = (
  <Select size="sm" aria-label="In charge">
    <option>Anyone in charge</option>
    <option>Nora</option>
    <option>Leo</option>
  </Select>
);
const groups = (
  <>
    {on}
    {paused}
    <Ended />
    <Others />
  </>
);

export const FullList: Story = {
  render: () => (
    <Frame {...head} newMenu={newMenu} filter={filter} footer={footer}>
      {groups}
    </Frame>
  ),
};

/** While one task is being read, its Assign button is busy and the ones of the other rows wait. */
export const AssignWaiting: Story = {
  render: () => (
    <Frame {...head}>
      <ScheduledGroup label="On this account, not part of this org">
        {['Morning press review', 'Weekly review', 'Monthly export'].map((name, index) => (
          <ScheduledRow
            key={name}
            name={name}
            frequency="Every day at 07:30"
            assign={{ label: 'Assign', ariaLabel: `Assign ${name}`, onClick: noop, busy: index === 0, disabled: index > 0 }}
            link={link}
          />
        ))}
      </ScheduledGroup>
    </Frame>
  ),
};

export const OthersClosed: Story = {
  render: () => (
    <Frame {...head} newMenu={newMenu} footer={footer}>
      {on}
      <Others initialOpen={false} />
    </Frame>
  ),
};

/** Under 560 px the result takes its own line, under the name. */
export const Narrow: Story = {
  render: () => (
    <Frame width="calc(var(--size-settings-column) + var(--size-popover))" {...head} newMenu={newMenu} filter={filter} footer={footer}>
      {groups}
    </Frame>
  ),
};

const results: [StatusTone, string][] = [
  ['fine', 'Done'],
  ['fine', 'Nothing to do'],
  ['action', 'Check this'],
  ['failed', 'Failed'],
  ['action', 'Needs your OK'],
  ['stopped', 'Stopped'],
  ['unknown', 'Was running at 09:12'],
  ['unknown', 'Not confirmed'],
  ['unknown', 'Last run on 9 April, later runs not confirmed'],
  ['unknown', 'Finished'],
  ['action', 'Switched on again on Claude'],
  ['action', 'Cannot read the org'],
];

export const EveryResult: Story = {
  render: () => (
    <Frame>
      <ScheduledGroup label="On">
        {results.map(([tone, label]) => (
          <Task key={label} who="nora" name={`Result: ${label.split(' on ')[0]}`} frequency="Every day at 08:30" nextRun="Next: tomorrow at 08:30" status={{ tone, label }} />
        ))}
      </ScheduledGroup>
    </Frame>
  ),
};

export const LongName: Story = {
  render: () => (
    <Frame width="calc(var(--size-settings-column) + var(--size-popover))">
      <ScheduledGroup label="On">
        <Task key="a" who="leo" name="Weekly comparison of the two customer tables, with the differences listed one by one" frequency="Every Monday at 09:00" nextRun="Next: Mon 11 May at 09:00" status={done} />
        <ScheduledRow key="b" name="A task outside the org with a name far too long to fit on one line of this column" frequency="Every day at 07:30" link={link} />
      </ScheduledGroup>
    </Frame>
  ),
};

/** Rows that are not interactive, and the fallback when no result can be read. */
export const RowForms: Story = {
  render: () => (
    <Frame>
      <ScheduledGroup label="On">
        <ScheduledRow key="a" name="Friday summary" frequency="Every Friday at 16:00" avatar={people.sam} />
        <ScheduledRow key="b" name="Post ideas" frequency="Every Wednesday at 10:00" avatar={people.marta} statusText="Result not read" link={link} more={menu} onOpen={noop} openLabel="Post ideas, Marta, every Wednesday at 10:00" />
      </ScheduledGroup>
    </Frame>
  ),
};

export const Loading: Story = {
  render: () => <Frame {...head} checkedText={undefined} refresh={undefined} loading={{ label: 'Loading scheduled tasks', rows: 3 }} footer={footer} />,
};

const empty = {
  title: 'Nothing scheduled yet',
  body: 'Ask for something you do every day or every week. Claude does it, even with this computer off, and the one in charge explains how it went.',
  action: { label: 'New', menuLabel: 'New task', items: newMenu.items },
};
const emptyHead: Partial<ScheduledAreaProps> = { ...head, notes: head.notes?.slice(1) };

export const Empty: Story = { render: () => <Frame {...emptyHead} empty={empty} footer={footer} /> };

export const EmptyWithExamples: Story = {
  render: () => (
    <Frame
      {...emptyHead}
      footer={footer}
      empty={{
        ...empty,
        examplesLabel: 'Examples',
        examples: [
          { id: '1', label: 'Every morning read a channel and update a page with the decisions taken', onClick: noop },
          { id: '2', label: 'Every Friday draft a summary of the week for me to check', onClick: noop },
          { id: '3', label: 'Every Monday list what is late on our board', description: 'It only reports to you', onClick: noop },
        ],
      }}
    >
      <Others />
    </Frame>
  ),
};

export const FailedReading: Story = {
  render: () => (
    <Frame
      {...head}
      checkedText="Checked yesterday at 18:40"
      newMenu={newMenu}
      notices={
        <Banner tone="danger" actionLabel="Try again">
          We could not read your tasks. These are the ones of the last reading.
        </Banner>
      }
      footer={footer}
    >
      {on}
      {paused}
    </Frame>
  ),
};

export const Refreshing: Story = {
  render: () => (
    <Frame {...head} refresh={{ label: 'Check again', onClick: noop, busy: true }} newMenu={newMenu}>
      {on}
    </Frame>
  ),
};

export const NoFilledButton: Story = { render: () => <Frame {...head}>{on}</Frame> };

function Searching() {
  const [value, setValue] = useState('week');
  return (
    <Frame {...head} newMenu={newMenu} filter={filter} search={{ label: 'Search by name', value, onChange: setValue }} status="1 task">
      <ScheduledGroup label="On">
        <Task key="c" who="leo" name="Weekly numbers" frequency="Every Monday at 09:00" nextRun="Next: Mon 11 May at 09:00" status={done} />
      </ScheduledGroup>
    </Frame>
  );
}
export const FilterAndSearch: Story = { render: () => <Searching /> };

export const Detail: Story = {
  render: () => <Frame {...head} backLabel="All scheduled tasks" detail={<p>The detail of one task is drawn here.</p>} />,
};

/** A task opened: the back button is the view's, the detail draws none. */
export const TaskDetail: Story = {
  name: 'Detail of a task',
  render: () => (
    <Frame
      {...head}
      backLabel="All scheduled tasks"
      detail={
        <ScheduledDetail
          name="Decisions from the channel"
          owner={{ name: people.nora.name, avatar: { look: people.nora.look } }}
          ownerLine="In charge: Nora (Product)"
          frequency="Every weekday at 08:30"
          nextRun="Next: tomorrow at 08:30"
          actions={[{ id: 'run', label: 'Run now' }, { id: 'pause', label: 'Pause' }, { id: 'edit', label: 'Edit' }]}
          more={menu}
          runs={{ title: 'Runs', note: 'This list may be missing some runs.', emptyLabel: 'No run found yet.' }}
        />
      }
    />
  ),
};

/** Italian strings, which are longer: nothing is cut but a long name. */
export const Italian: Story = {
  render: () => (
    <Frame
      label="Programmati"
      title="Programmati"
      backLabel="Torna alla chat"
      newMenu={{ ...newMenu, label: 'Nuovo', menuLabel: 'Nuovo lavoro' }}
      accountLine="Sul tuo account Claude nome@esempio.it"
      checkedText="Controllato alle 09:12"
      refresh={{ label: 'Controlla di nuovo', onClick: noop }}
      checksNote="L’app controlla solo quando apri questa org e questa pagina."
      notes={[
        'Questi lavori li esegue Claude, anche a computer spento. Per quelli dell’org, il responsabile ti spiega com’è andata.',
        'Per mostrare l’elenco, Claude legge nomi e istruzioni di tutti i lavori del tuo account. L’app non conserva nulla di quelli fuori da questa org.',
      ]}
      filter={
        <Select size="sm" aria-label="Responsabile">
          <option>Tutti i responsabili</option>
        </Select>
      }
      footer={{ text: 'Ne manca uno?', linkLabel: 'Aggiungilo con il suo link.', onClick: noop }}
    >
      <ScheduledGroup label="Attivi">
        <Task key="a" who="nora" name="Decisioni dal canale" frequency="Dal lunedì al venerdì alle 08:30" nextRun="Prossimo: domani alle 08:30" status={{ tone: 'fine', label: 'Fatto, 4 righe' }} />
        <Task key="b" who="leo" name="Numeri della settimana" frequency="Ogni lunedì alle 09:00" nextRun="Prossimo: lun 11 mag alle 09:00" status={{ tone: 'action', label: 'Da controllare' }} />
      </ScheduledGroup>
      <ScheduledGroup label="Su questo account, fuori da questa org">
        <ScheduledRow
          key="a"
          name="Rassegna del mattino"
          frequency="Ogni giorno alle 07:30"
          nextRun="Prossimo: domani alle 07:30"
          status={{ tone: 'unknown', label: 'Ultima esecuzione il 9 aprile, le successive non confermate' }}
          assign={{ label: 'Affida', ariaLabel: 'Affida Rassegna del mattino', onClick: noop }}
          more={{ label: 'Altre azioni', items: [{ id: 'open', label: 'Apri su Claude' }] }}
        />
        <ScheduledRow key="b" name="Revisione settimanale" chip="Creato da Claude" frequency="Ogni venerdì alle 18:00" lastRunText="Ultima esecuzione ven 1 mag alle 18:00" link={{ label: 'Apri su Claude', hint: 'si apre nel browser', onClick: noop }} />
      </ScheduledGroup>
    </Frame>
  ),
};
