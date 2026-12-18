import { forwardRef, useId, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { Chip } from '../Chip/Chip';
import { OptionGroup, OptionRow } from '../OptionRow/OptionRow';
import { TextInput } from '../TextInput/TextInput';
import { cx } from '../_internal/refs';

export interface QuestionOption {
  value: string;
  label: string;
  /** Under the label, `type.small` muted. */
  description?: string;
  recommended?: boolean;
  /** Shown in the "Preview" block while this option is hovered or focused. */
  preview?: string;
}

export interface QuestionBlock {
  id: string;
  /** The question's own short header, in a Chip. */
  header: string;
  question: string;
  /** "Pick one" or "Pick one or more". */
  hint: string;
  multiple?: boolean;
  options: QuestionOption[];
  /** Name of the Other input ("Other: {question}"). */
  otherLabel: string;
}

export interface QuestionAnswer {
  id: string;
  values: string[];
  other: string;
}

export interface QuestionCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'onSubmit'> {
  /** "A question for you". */
  title: string;
  questions: QuestionBlock[];
  /** "Recommended". */
  recommendedLabel: string;
  /** "Preview". */
  previewLabel: string;
  /** "Type your own answer". */
  otherPlaceholder: string;
  sendLabel: string;
  skipLabel: string;
  /** Disables Send while the answer goes out. */
  sending?: boolean;
  onSend?: (answers: QuestionAnswer[]) => void;
  /** Denies the call. */
  onSkip?: () => void;
}

function Block({ block, answer, onChange, recommendedLabel, previewLabel, otherPlaceholder }: {
  block: QuestionBlock;
  answer: QuestionAnswer;
  onChange: (next: QuestionAnswer) => void;
  recommendedLabel: string;
  previewLabel: string;
  otherPlaceholder: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const questionId = useId();
  const preview = block.options.find((o) => o.value === hovered)?.preview;
  const rows = block.options.map((o) => (
    <OptionRow
      key={o.value}
      value={o.value}
      label={o.label}
      description={o.description}
      recommended={o.recommended ? recommendedLabel : undefined}
      onMouseEnter={() => setHovered(o.value)}
      onMouseLeave={() => setHovered(null)}
      onFocus={() => setHovered(o.value)}
      onBlur={() => setHovered(null)}
    />
  ));
  return (
    <div className="ds-question-block">
      <Chip>{block.header}</Chip>
      <p id={questionId} className="ds-question-block__question">
        {block.question}
      </p>
      <p className="ds-question-block__hint">{block.hint}</p>
      {block.multiple ? (
        <OptionGroup mode="multiple" aria-labelledby={questionId} values={answer.values} onValuesChange={(values) => onChange({ ...answer, values })}>
          {rows}
        </OptionGroup>
      ) : (
        // A single choice: typing in Other clears the picked option.
        <OptionGroup aria-labelledby={questionId} value={answer.values[0] ?? ''} onValueChange={(value) => onChange({ ...answer, values: [value], other: '' })}>
          {rows}
        </OptionGroup>
      )}
      {preview ? (
        <pre className="ds-question-block__preview" role="group" aria-label={previewLabel}>
          {preview}
        </pre>
      ) : null}
      <TextInput
        size="sm"
        aria-label={block.otherLabel}
        placeholder={otherPlaceholder}
        value={answer.other}
        onChange={(event) => onChange({ ...answer, other: event.target.value, values: block.multiple ? answer.values : [] })}
      />
    </div>
  );
}

/** The agent asks one or more questions in the thread. Send is the thread's primary until sent; Skip denies the call. */
export const QuestionCard = forwardRef<HTMLElement, QuestionCardProps>(function QuestionCard(
  { title, questions, recommendedLabel, previewLabel, otherPlaceholder, sendLabel, skipLabel, sending = false, onSend, onSkip, className, ...rest },
  ref,
) {
  const [answers, setAnswers] = useState<QuestionAnswer[]>(() => questions.map((q) => ({ id: q.id, values: [], other: '' })));
  const answered = answers.every((a) => a.values.length > 0 || a.other.trim() !== '');
  return (
    <Card {...rest} ref={ref} title={title} className={cx('ds-question-card', className)}>
      {questions.map((block, index) => (
        <Block
          key={block.id}
          block={block}
          answer={answers[index] ?? { id: block.id, values: [], other: '' }}
          onChange={(next) => setAnswers((all) => all.map((a, i) => (i === index ? next : a)))}
          recommendedLabel={recommendedLabel}
          previewLabel={previewLabel}
          otherPlaceholder={otherPlaceholder}
        />
      ))}
      <div className="ds-question-card__footer">
        <Button size="sm" variant="primary" loading={sending} disabled={!answered || sending} onClick={() => onSend?.(answers)}>
          {sendLabel}
        </Button>
        <Button size="sm" variant="quiet" disabled={sending} onClick={onSkip}>
          {skipLabel}
        </Button>
      </div>
    </Card>
  );
});
