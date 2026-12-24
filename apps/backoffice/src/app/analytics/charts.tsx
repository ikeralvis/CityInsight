'use client';

import { useState } from 'react';

// First two slots of the validated categorical palette: colour follows the series.
export const SERIES = { received: '#2a78d6', resolved: '#eb6834' };

/** A round upper value for the axis, so the gridlines are whole numbers. */
function niceMax(value: number) {
  for (const step of [4, 10, 20, 40, 100, 200, 400, 1000]) if (value <= step) return step;
  return Math.ceil(value / 1000) * 1000;
}

/** Grouped columns by week. Mouse shows the values; the table below the chart holds them all. */
export function WeeklyChart({ weeks, names }: { weeks: { label: string; received: number; resolved: number }[]; names: { received: string; resolved: string } }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(1, ...weeks.flatMap((w) => [w.received, w.resolved])));
  const every = Math.ceil(weeks.length / 8);
  const shown = active === null ? null : weeks[active];

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        {(['received', 'resolved'] as const).map((key) => (
          <span key={key} className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm" style={{ background: SERIES[key] }} />
            {names[key]}
          </span>
        ))}
        <span className="text-muted tabular-nums sm:ml-auto" aria-hidden>
          {shown ? `${shown.label}: ${shown.received} ${names.received.toLowerCase()}, ${shown.resolved} ${names.resolved.toLowerCase()}` : ''}
        </span>
      </figcaption>
      <div aria-hidden className="flex gap-2">
        <div className="flex h-48 flex-col justify-between text-right text-xs text-muted tabular-nums">
          <span className="-mt-2">{max}</span>
          <span>{max / 2}</span>
          <span className="-mb-2">0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-48 items-end border-b border-control">
            <span className="absolute inset-x-0 top-0 border-t border-line" />
            <span className="absolute inset-x-0 top-1/2 border-t border-line" />
            {weeks.map((week, i) => (
              <div
                key={week.label}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                className={`relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 px-px ${active === i ? 'bg-subtle' : ''}`}
              >
                {(['received', 'resolved'] as const).map((key) => (
                  <span key={key} className="w-full max-w-3 rounded-t" style={{ height: `${(week[key] / max) * 100}%`, background: SERIES[key] }} />
                ))}
              </div>
            ))}
          </div>
          <div className="flex pt-1 text-xs text-muted">
            {weeks.map((week, i) => (
              <span key={week.label} className="min-w-0 flex-1 whitespace-nowrap">{i % every === 0 ? week.label : ''}</span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

/** One series, one hue; the value is written next to each bar. */
export function BarList({ items }: { items: { label: string; value: number; note?: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.label} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>{item.label}</span>
            <span className="tabular-nums">
              <span className="font-semibold">{item.value}</span>
              {item.note && <span className="text-muted"> {item.note}</span>}
            </span>
          </div>
          <span aria-hidden className="h-2 rounded-r" style={{ width: `${(item.value / max) * 100}%`, background: SERIES.received }} />
        </li>
      ))}
    </ul>
  );
}
