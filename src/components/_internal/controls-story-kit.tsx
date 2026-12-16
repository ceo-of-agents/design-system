import type { ReactNode } from 'react';
import './controls-story-kit.css';

export interface StateGridRow<S extends string> {
  label: string;
  render: (state: S) => ReactNode;
}

/** A static grid: one row per variant or size, one column per state. Used by stories only. */
export function StateGrid<S extends string>({ states, rows }: { states: readonly S[]; rows: StateGridRow<S>[] }) {
  return (
    <table className="ds-kit-grid">
      <thead>
        <tr>
          <th scope="col" />
          {states.map((state) => (
            <th key={state} scope="col">
              {state}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {states.map((state) => (
              <td key={state}>{row.render(state)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Light and dark side by side. `[data-theme]` works on any element. */
export function ThemeSplit({ children }: { children: ReactNode }) {
  return (
    <div className="ds-kit-split">
      {(['light', 'dark'] as const).map((theme) => (
        <section key={theme} data-theme={theme} className="ds-kit-theme" aria-label={theme}>
          {children}
        </section>
      ))}
    </div>
  );
}
