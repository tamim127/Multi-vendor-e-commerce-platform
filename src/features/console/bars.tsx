import * as React from 'react';

/** Small bar chart for a daily series. Values are also exposed as text. */
export function BarSeries({
  data,
  format,
  label,
}: {
  data: Array<{ label: string; value: number }>;
  format: (value: number) => string;
  label: string;
}): React.JSX.Element {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="space-y-2">
      <div className="flex h-44 items-end justify-center gap-1" aria-hidden="true">
        {data.map((d) => (
          <div key={d.label} className="group relative flex h-full max-w-14 flex-1 items-end">
            <div
              className="w-full rounded-t-md bg-accent transition-opacity group-hover:opacity-80"
              style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
              title={`${d.label}: ${format(d.value)}`}
            />
          </div>
        ))}
      </div>
      <figcaption className="flex justify-between text-xs text-fg-muted">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </figcaption>
      <ul className="sr-only" aria-label={label}>
        {data.map((d) => (
          <li key={d.label}>
            {d.label}: {format(d.value)}
          </li>
        ))}
      </ul>
    </figure>
  );
}
