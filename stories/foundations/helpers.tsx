import type { ReactNode } from 'react';
import type { TokenLeaf } from '../../src/tokens';
import './foundations.css';

export interface Flat {
  readonly name: string;
  readonly leaf: TokenLeaf;
}

const isLeaf = (n: unknown): n is TokenLeaf =>
  typeof n === 'object' && n !== null && 'var' in n && typeof (n as { var: unknown }).var === 'string';

/** Flatten a token subtree into dotted names; a trailing "default" segment is dropped. */
export function flat(node: object, prefix: string[] = []): Flat[] {
  return Object.entries(node).flatMap(([key, value]) => {
    const path = [...prefix, key];
    if (isLeaf(value)) return [{ name: path.filter((s) => s !== 'default').join('.'), leaf: value }];
    return flat(value as object, path);
  });
}

export function Page({ title, lede, children }: { title: string; lede: string; children: ReactNode }) {
  return (
    <div className="fd-page">
      <h1>{title}</h1>
      <p className="fd-lede">{lede}</p>
      {children}
    </div>
  );
}
