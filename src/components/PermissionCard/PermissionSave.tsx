import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { Button } from '../Button/Button';
import { Divider } from '../Divider/Divider';
import { FormField } from '../FormField/FormField';
import { Icon } from '../Icon/Icon';
import { Radio, RadioGroup } from '../Radio/Radio';
import { TextInput } from '../TextInput/TextInput';
import { PermissionCode } from './PermissionCode';
import type { PermissionCardChoice, PermissionCardSave } from './PermissionCard';

/** Notes and errors are read out once typing has paused this long. */
const ANNOUNCE_PAUSE_MS = 500;

export interface PermissionSaveProps {
  save: PermissionCardSave;
  scrollLabel?: string;
  last: boolean;
  onConfirm: (choice?: PermissionCardChoice) => void | boolean | Promise<void | boolean>;
  /** Back to step 1. The form, if open, has been reported closed. */
  onCancel: () => void;
  /** True when the step was just opened by the person: it takes focus. */
  takeFocus: MutableRefObject<boolean>;
  /** Set when the step goes while it holds focus. */
  lostFocus: MutableRefObject<boolean>;
  /** A save is on its way. */
  pending: MutableRefObject<boolean>;
}

/** Step 2: what would be saved, with its notes, and for a command the form that changes it. */
export function PermissionSave({ save, scrollLabel, last, onConfirm, onCancel, takeFocus, lostFocus, pending }: PermissionSaveProps) {
  const { edit } = save;
  const base = useId();
  const sentenceId = `${base}-sentence`;
  const codeId = `${base}-code`;
  const notesId = `${base}-notes`;
  const scopeId = `${base}-scope`;
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);

  // The form's own state: it goes with the step, so opening again starts from the proposal.
  const [form, setForm] = useState<{ kind: PermissionCardChoice['kind']; start: string; exact: string } | null>(null);
  const editing = Boolean(edit && form);
  const text = form ? form[form.kind] : '';
  const error = edit?.error;
  const invalid = Boolean(error);
  const notesShown = !(editing && invalid);

  useLayoutEffect(() => {
    lostFocus.current = false;
    const root = rootRef.current;
    if (takeFocus.current) {
      takeFocus.current = false;
      root?.focus({ preventScroll: true });
      buttonsRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
    return () => {
      if (root?.contains(document.activeElement)) lostFocus.current = true;
    };
  }, [takeFocus, lostFocus]);

  const open = () => {
    if (!edit) return;
    setForm({ ...edit.initial });
    edit.onChange?.({ kind: edit.initial.kind, text: edit.initial[edit.initial.kind] });
  };
  useEffect(() => {
    const field = fieldRef.current;
    if (!editing || !field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [editing]);

  const change = (next: NonNullable<typeof form>) => {
    setForm(next);
    edit?.onChange?.({ kind: next.kind, text: next[next.kind] });
  };

  const cancel = () => {
    if (form) edit?.onChange?.(null);
    onCancel();
  };

  // Esc anywhere on the card is Cancel. A native listener, so the event stops here and reaches no outer handler.
  const cancelRef = useRef(cancel);
  cancelRef.current = cancel;
  useEffect(() => {
    const card = rootRef.current?.closest<HTMLElement>('.ds-permission-card');
    if (!card) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      cancelRef.current();
    };
    card.addEventListener('keydown', onKeyDown);
    return () => card.removeEventListener('keydown', onKeyDown);
  }, []);

  const toField = () => fieldRef.current?.focus();
  const confirm = () => {
    if (pending.current) return;
    const result = onConfirm(form && edit ? { kind: form.kind, text } : undefined);
    if (typeof result === 'object' && result !== null) {
      pending.current = true;
      void result
        .then((saved) => {
          if (saved === false) toField();
        })
        .finally(() => {
          pending.current = false;
        });
    } else if (result === false) {
      toField();
    }
  };

  // One live region while editing: the error, else the notes, after a pause, and only when it differs from what was last read.
  const noteText = save.notes.map((note) => note.text).join(' ');
  const spoken = error || noteText;
  const read = useRef<string | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!editing) return undefined;
    // What the form opened with is not a change.
    if (read.current === null) read.current = noteText;
    const timer = setTimeout(() => {
      if (spoken === read.current) return;
      read.current = spoken;
      setMessage(spoken);
    }, ANNOUNCE_PAUSE_MS);
    return () => clearTimeout(timer);
    // `text` restarts the pause on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, spoken, text]);

  return (
    <>
      {/* Outside the group, so its focus ring does not run through the hairline. */}
      <Divider />
      <div
        ref={rootRef}
        role="group"
        tabIndex={-1}
        data-permission-step=""
        className="ds-permission-card__save"
        {...(editing
          ? { 'aria-label': edit?.ariaLabel }
          : { 'aria-labelledby': save.code ? `${sentenceId} ${codeId}` : sentenceId })}
        aria-describedby={notesShown && save.notes.length ? `${notesId} ${scopeId}` : scopeId}
      >
        {form && edit ? (
          <>
            <FormField group label={edit.kindLabel} announceError={false}>
              {(control) => (
                <RadioGroup
                  name={`${base}-kind`}
                  aria-labelledby={control['aria-labelledby']}
                  value={form.kind}
                  onValueChange={(kind) => change({ ...form, kind: kind as PermissionCardChoice['kind'] })}
                >
                  <Radio value="start" label={edit.startLabel} />
                  <Radio value="exact" label={edit.exactLabel} />
                </RadioGroup>
              )}
            </FormField>
            <FormField label={edit.fieldLabel} error={error} announceError={false}>
              {(control) => (
                <TextInput
                  ref={fieldRef}
                  id={control.id}
                  variant="code"
                  dir="ltr"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  aria-describedby={control['aria-describedby']}
                  invalid={control.invalid}
                  value={text}
                  onChange={(event) => change({ ...form, [form.kind]: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.preventDefault();
                  }}
                />
              )}
            </FormField>
          </>
        ) : (
          <>
            <p id={sentenceId} className="ds-permission-card__text">
              {save.sentence}
            </p>
            {save.code || edit ? (
              <div className="ds-permission-card__saved">
                <div className="ds-permission-card__saved-row">
                  {save.code ? <PermissionCode code={{ text: save.code }} scrollLabel={scrollLabel} labelledBy={sentenceId} textId={codeId} /> : null}
                  {edit ? (
                    <Button size="sm" variant="quiet" className="ds-permission-card__edit" aria-label={edit.ariaLabel} onClick={open}>
                      {edit.label}
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </>
        )}
        {notesShown && save.notes.length ? (
          <ul id={notesId} className="ds-permission-card__notes">
            {save.notes.map((note, index) => (
              <li key={index} className={note.tone === 'warning' ? 'ds-permission-card__note is-warning' : 'ds-permission-card__note'}>
                {note.tone === 'warning' ? <Icon name="alert" size={16} className="ds-permission-card__note-icon" /> : null}
                <span>{note.text}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <p id={scopeId} className="ds-permission-card__muted">
          {save.scope}
        </p>
        <div ref={buttonsRef} className="ds-permission-card__buttons">
          <Button
            size="sm"
            variant={last ? 'primary' : 'quiet'}
            aria-disabled={invalid || undefined}
            // A button with aria-disabled ignores clicks: the press that must lead to the field is caught before it.
            onClickCapture={invalid ? toField : undefined}
            onClick={confirm}
          >
            {save.confirmLabel}
          </Button>
          <Button size="sm" variant="quiet" onClick={cancel}>
            {save.cancelLabel}
          </Button>
        </div>
        {editing ? (
          <div className="ds-visually-hidden" aria-live="polite">
            {message}
          </div>
        ) : null}
      </div>
    </>
  );
}
