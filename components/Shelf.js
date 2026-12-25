"use client";

import { getBand } from "@/lib/calculateCBR";

const DOT = { high: "bg-high", mid: "bg-mid", low: "bg-low" };

// Saved books, best score first, so any two can be compared at a glance.
export default function Shelf({ shelf, currentKey, onOpen, onRemove }) {
  if (shelf.length === 0) return null;
  const sorted = [...shelf].sort((a, b) => b.cbr - a.cbr);
  return (
    <section aria-labelledby="shelf-title">
      <h2 id="shelf-title" className="font-book text-2xl font-semibold">Your shelf</h2>
      <p className="mt-1 text-sm text-soft">Saved on this device, highest score first.</p>
      <ol className="glass mt-4 divide-y divide-line rounded-2xl px-2">
        {sorted.map((b) => {
          const band = getBand(b.cbr);
          return (
            <li key={b.key} className="flex items-center gap-1">
              <button
                type="button"
                aria-current={b.key === currentKey || undefined}
                onClick={() => onOpen(b)}
                className="grid min-h-16 min-w-0 flex-1 cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 rounded-xl px-3 py-2.5 text-left sm:grid-cols-[1fr_12rem_4rem]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-book font-semibold">{b.title}</span>
                  <span className="block truncate text-sm text-soft">
                    {b.author}
                    {b.key === currentKey && ", shown above"}
                  </span>
                </span>
                <span aria-hidden className="hidden h-2 overflow-hidden rounded-full bg-white/10 sm:block">
                  <span className="block h-full rounded-full bg-lamp" style={{ width: `${b.cbr}%` }} />
                </span>
                <span className="flex items-center justify-end gap-2 text-lg font-bold">
                  <span aria-hidden className={`size-2.5 rounded-full ${DOT[band.key]}`} />
                  {b.cbr.toFixed(1)}
                  <span className="sr-only">, {band.label}</span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`Remove ${b.title} from your shelf`}
                onClick={() => onRemove(b.key)}
                className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-soft hover:text-ink"
              >
                <svg aria-hidden viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                  <path d="M3.5 3.5l9 9m0-9l-9 9" />
                </svg>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
