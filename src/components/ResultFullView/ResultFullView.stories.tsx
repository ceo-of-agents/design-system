import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { Tooltip } from '../Tooltip/Tooltip';
import { ResultFullView } from './ResultFullView';
import type { ResultFullViewProps } from './ResultFullView';

const button = (label: string, icon: IconName) => (
  <Tooltip content={label} placement="bottom">
    <IconButton size="sm" label={label}>
      <Icon name={icon} size={16} />
    </IconButton>
  </Tooltip>
);
const documentActions = (
  <>
    {button('Open in the default app', 'external-link')}
    {button('Show in folder', 'folder-open')}
  </>
);
const pageActions = button('Show in folder', 'folder-open');

const paragraphs = Array.from({ length: 14 }, (_, i) => (
  <p key={i}>
    {i + 1}. The launch starts with the people who asked for it, then opens to everyone once the first answers are in.
  </p>
));
const text = (
  <MarkdownBody>
    <h2>Three steps</h2>
    {paragraphs}
  </MarkdownBody>
);

const months = ['July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
/** About 900 px wide. */
const wide = (
  <MarkdownBody wideTables>
    <h2>Orders by area</h2>
    <p>The table is wider than the text, so it grows on both sides.</p>
    <table>
      <thead>
        <tr>
          <th>Area of the delivery</th>
          {months.map((month) => (
            <th key={month}>{month}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {['North and lakes', 'Centre', 'South, coast and islands'].map((area, row) => (
          <tr key={area}>
            <td>{area}</td>
            {months.map((month, i) => (
              <td key={month}>€ {12 + row}.{480 + i * 35}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {paragraphs}
  </MarkdownBody>
);

/** Stands for the native page the app places over the element. */
const page = <div style={{ height: '100%', background: 'var(--color-bg-raised)' }} />;

const isolated = 'Isolated page: no internet and no access to your files';

const documentProps: ResultFullViewProps = {
  kind: 'document',
  open: true,
  onClose: () => undefined,
  title: 'Launch plan',
  meta: 'Document, by Sam, last changed at 10:42',
  actions: documentActions,
  closeLabel: 'Close',
  closeShortcut: 'Esc',
  children: text,
};
const pageProps: ResultFullViewProps = {
  kind: 'page',
  isolated,
  open: true,
  onClose: () => undefined,
  title: 'Price page',
  meta: 'Page, by Sam',
  actions: pageActions,
  closeLabel: 'Close',
  closeShortcut: 'Esc',
  children: page,
};

const meta: Meta<typeof ResultFullView> = {
  title: 'Organisms/Result full view',
  tags: ['autodocs'],
  component: ResultFullView,
  parameters: {
    docs: {
      story: { inline: false, height: 'var(--size-viewport)' },
      description: {
        component:
          'A result over the whole window, at `z.view`: a header that moves the window, then a document in a column of `size.measure` or a page edge to edge under its page line. What is behind is inert, focus is trapped, Escape closes it. Show a native page when `onOpened` is called, hide it when `onClose` is.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ResultFullView>;

export const Document: Story = { render: () => <ResultFullView {...documentProps} /> };
export const WideTable: Story = { name: 'Wide table', render: () => <ResultFullView {...documentProps}>{wide}</ResultFullView> };
export const Working: Story = {
  render: () => <ResultFullView {...documentProps} working meta="Sam is working on it" />,
};
export const Page: Story = { render: () => <ResultFullView {...pageProps} /> };
export const NewVersion: Story = {
  name: 'Page with new version',
  render: () => <ResultFullView {...pageProps} newVersion="There is a new version" updateLabel="Update" />,
};
export const Stopped: Story = {
  name: 'Page stopped',
  render: () => (
    <ResultFullView
      {...pageProps}
      status="message"
      message={{ title: 'This page stopped responding, so the app closed it.', actionLabel: 'Open it again', onAction: () => undefined }}
    />
  ),
};
export const Missing: Story = {
  name: 'File missing banner',
  render: () => (
    <ResultFullView
      {...documentProps}
      banner={
        <Banner actionLabel="Ask Robin to find it" onAction={() => undefined}>
          This file is no longer here. It may have been moved or deleted.
        </Banner>
      }
    />
  ),
};
export const LongText: Story = {
  name: 'Long text',
  render: () => (
    <ResultFullView
      {...pageProps}
      windowButtonsInset
      title="3. Ordini mese per mese e zona per zona, a confronto con l'anno scorso e con il piano di quest'anno"
      meta="Pagina, di Sam (Ingegneria e assistenza ai clienti), ultima modifica alle 10:42"
      isolated="Pagina isolata: senza internet e senza nessun accesso ai tuoi file e cartelle"
      newVersion="C'è una nuova versione pronta"
      updateLabel="Aggiorna ora"
      closeLabel="Chiudi"
    />
  ),
};

function Opening() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const enlarge = useRef<HTMLButtonElement>(null);
  return (
    <div style={{ padding: 'var(--space-16)' }}>
      <Button ref={enlarge} onClick={() => setOpen(true)}>
        Enlarge
      </Button>
      <ResultFullView
        {...pageProps}
        open={open}
        onOpened={() => setShown(true)}
        onClose={() => {
          setShown(false);
          setOpen(false);
        }}
        returnFocus={enlarge}
      >
        {shown ? page : null}
      </ResultFullView>
    </div>
  );
}
export const OpenAndClose: Story = { name: 'Open and close', render: () => <Opening /> };
