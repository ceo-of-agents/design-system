import { useId } from 'react';
import type { ReactNode } from 'react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Radio, RadioGroup } from '../Radio/Radio';
import { TextInput } from '../TextInput/TextInput';
import { SkillNameClashPlate } from '../ConnectSkillDialog/ConnectSkillDialog';
import type { SkillNameClash } from '../ConnectSkillDialog/ConnectSkillDialog';

export interface RoleSkillMode {
  value: string;
  label: string;
  hint: string;
  /** Disables this option alone (the others stay available). */
  disabled?: boolean;
  /** A note after the hint, in the hint's muted style ("Needs the Skill tool."). */
  note?: ReactNode;
}

export interface RoleSkillRow {
  id: string;
  name: string;
  /** "This org's own" or "Not found". */
  source: string;
  /** "about 1,050 tokens". */
  tokens: string;
  /** "Disconnect {skill}". */
  disconnectLabel: string;
}

export interface RoleSkillCandidate {
  id: string;
  name: string;
  source?: string;
  /** "Connect", "Check first" or "See problem". */
  actionLabel: string;
  /** Muted words instead of the button ("Full: disconnect one first."). */
  blockedText?: string;
  onAction?: () => void;
}

export interface RoleSkillsPanelProps {
  open: boolean;
  onClose: () => void;
  /** "Skills: {name}". */
  title: string;
  closeLabel: string;
  inline?: boolean;
  /** "How {name} uses skills". */
  modeLabel: string;
  modes: RoleSkillMode[];
  mode: string;
  onModeChange?: (value: string) => void;
  /** The agent file has no Skill tool: "Ask the chief of staff" as a quiet button. */
  askLabel?: string;
  onAsk?: () => void;
  /** A picture or avatar drawn before the title text. Decorative: the title names the dialog. */
  titleAvatar?: ReactNode;
  /** The drift plate ("Out of step with the agent file") with its fix, and an optional heading and second action. Read as a status. */
  drift?: { text: string; heading?: string; actionLabel?: string; onAction?: () => void; busy?: boolean; secondaryLabel?: string; onSecondary?: () => void };
  /** "This org is closed, so nothing can be changed." Disables the changes. */
  closedNote?: string;
  /** The "Skills" list name. */
  listLabel: string;
  /** "{count} of {max}". */
  countText: string;
  skills: RoleSkillRow[];
  onDisconnect?: (id: string) => void;
  /** The empty line of the list. */
  emptyText?: string;
  /** "Assigned skills add about {count} tokens to every chat with {name} (estimate)." */
  totalText?: string;
  /** The heavy warning, a plate. */
  heavyText?: string;
  /** "Add skill" group. */
  addHeading: string;
  searchLabel: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  /** A name clash for the skill being added, drawn right after the search field. */
  clash?: Omit<SkillNameClash, 'id'>;
  /** A warning before adding a large skill, drawn after the clash plate, with its confirm and cancel actions. */
  large?: { text: string; actionLabel: string; onAction?: () => void; cancelLabel?: string; onCancel?: () => void; busy?: boolean };
  candidates: RoleSkillCandidate[];
  addEmptyText?: string;
  /** The footer's quiet "Close". The dialog has no primary. */
  closeButtonLabel: string;
  /** A danger line at the end of the body (a change that failed). Read out as an alert. */
  error?: string;
  /** A muted line after `error`. */
  footerNote?: string;
}

/** The skills of one role: how it uses skills, the assigned list with its token cost, and the skills it could add. Every button is quiet: the dialog has no primary. */
export function RoleSkillsPanel(props: RoleSkillsPanelProps) {
  const listId = useId();
  const addId = useId();
  const closed = Boolean(props.closedNote);
  const section = (id: string, title: string, children: ReactNode) => (
    <section aria-labelledby={id} className="ds-role-skills__section">
      <h3 id={id} className="ds-role-skills__h">
        {title}
      </h3>
      {children}
    </section>
  );
  return (
    <Dialog
      open={props.open}
      onClose={props.onClose}
      title={
        props.titleAvatar ? (
          <span className="ds-role-skills__title">
            <span aria-hidden="true" className="ds-role-skills__title-avatar">
              {props.titleAvatar}
            </span>
            {props.title}
          </span>
        ) : (
          props.title
        )
      }
      closeLabel={props.closeLabel}
      size="lg"
      inline={props.inline}
      actions={
        <Button variant="quiet" onClick={props.onClose}>
          {props.closeButtonLabel}
        </Button>
      }
    >
      <div className="ds-role-skills">
        {props.closedNote ? (
          <Banner tone="neutral" role="status">
            {props.closedNote}
          </Banner>
        ) : null}
        {props.drift ? (
          <Banner
            tone="warning"
            role="status"
            heading={props.drift.heading}
            actionLabel={props.drift.actionLabel}
            onAction={props.drift.onAction}
            actionBusy={props.drift.busy}
            secondaryLabel={props.drift.secondaryLabel}
            onSecondary={props.drift.onSecondary}
          >
            {props.drift.text}
          </Banner>
        ) : null}
        <fieldset className="ds-role-skills__mode" disabled={closed}>
          <legend className="ds-visually-hidden">{props.modeLabel}</legend>
          <RadioGroup name="role-skills-mode" aria-label={props.modeLabel} value={props.mode} disabled={closed} onValueChange={props.onModeChange}>
            {props.modes.map((mode) => (
              <Radio
                key={mode.value}
                value={mode.value}
                label={mode.label}
                disabled={mode.disabled}
                hint={
                  mode.note ? (
                    <>
                      {mode.hint} {mode.note}
                    </>
                  ) : (
                    mode.hint
                  )
                }
              />
            ))}
          </RadioGroup>
          {props.askLabel ? (
            <Button variant="quiet" size="sm" onClick={props.onAsk}>
              {props.askLabel}
            </Button>
          ) : null}
        </fieldset>
        {section(
          listId,
          `${props.listLabel}`,
          <>
            <p className="ds-role-skills__muted">{props.countText}</p>
            {props.skills.length === 0 ? (
              <p className="ds-role-skills__muted">{props.emptyText}</p>
            ) : (
              <ul aria-label={props.listLabel} className="ds-role-skills__list">
                {props.skills.map((skill) => (
                  <li key={skill.id} className="ds-role-skills__row">
                    <span className="ds-role-skills__name">{skill.name}</span>
                    <span className="ds-role-skills__muted">{skill.source}</span>
                    <span className="ds-role-skills__muted">{skill.tokens}</span>
                    <IconButton label={skill.disconnectLabel} size="sm" disabled={closed} onClick={() => props.onDisconnect?.(skill.id)}>
                      <Icon name="close" size={16} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
            {props.totalText ? <p className="ds-role-skills__muted">{props.totalText}</p> : null}
            {props.heavyText ? <Banner tone="warning">{props.heavyText}</Banner> : null}
          </>,
        )}
        {section(
          addId,
          props.addHeading,
          <>
            <TextInput variant="search" size="sm" aria-label={props.searchLabel} placeholder={props.searchLabel} value={props.search ?? ''} disabled={closed} onChange={(event) => props.onSearchChange?.(event.target.value)} />
            {props.clash ? <SkillNameClashPlate {...props.clash} /> : null}
            {props.large ? (
              <Banner tone="warning" role="alert" actionLabel={props.large.actionLabel} onAction={props.large.onAction} actionBusy={props.large.busy} secondaryLabel={props.large.cancelLabel} onSecondary={props.large.onCancel}>
                {props.large.text}
              </Banner>
            ) : null}
            {props.candidates.length === 0 ? (
              <p className="ds-role-skills__muted">{props.addEmptyText}</p>
            ) : (
              <ul aria-label={props.addHeading} className="ds-role-skills__list">
                {props.candidates.map((item) => (
                  <li key={item.id} className="ds-role-skills__row">
                    <span className="ds-role-skills__name">{item.name}</span>
                    <span className="ds-role-skills__muted">{item.source}</span>
                    {item.blockedText ? (
                      <span className="ds-role-skills__muted">{item.blockedText}</span>
                    ) : (
                      <Button size="sm" variant="quiet" disabled={closed} onClick={item.onAction}>
                        {item.actionLabel}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>,
        )}
        {props.error ? (
          <p role="alert" className="ds-role-skills__error">
            {props.error}
          </p>
        ) : null}
        {props.footerNote ? <p className="ds-role-skills__muted">{props.footerNote}</p> : null}
      </div>
    </Dialog>
  );
}
