import './plain-text.css';

/** Text shown exactly as written: line breaks kept, long strings wrapped, never read as markdown or markup. */
export function PlainText({ text }: { text: string }) {
  return <pre className="ds-plain-text">{text}</pre>;
}
