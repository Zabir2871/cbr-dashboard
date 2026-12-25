"use client";

const FIELDS = [
  { key: "reviewsCount", label: "Text reviews", mode: "numeric" },
  { key: "ratingsCount", label: "Star ratings", mode: "numeric" },
  { key: "averageRating", label: "Average rating", mode: "decimal" },
  { key: "authorTotalRatings", label: "Author's total ratings", mode: "numeric" },
];

export default function InputEditor({ base, edits, onEdit, onReset }) {
  const edited = Object.keys(edits).length > 0;
  return (
    <details open={edited || undefined} className="glass group rounded-2xl p-5">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-4 gap-y-1 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">Adjust the inputs</span>
        <span className="text-sm font-semibold text-lamp group-open:hidden">{edited ? "Edited" : "Try other numbers"}</span>
      </summary>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <p className="max-w-xl text-sm leading-relaxed text-soft">
          Type any figure to see how the score moves. Take all four from the same site for a fair score.
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={!edited}
          className="min-h-11 cursor-pointer rounded-lg border border-line px-4 text-sm font-semibold disabled:cursor-default disabled:opacity-50"
        >
          Reset inputs
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {FIELDS.map((f) => (
          <label key={f.key} className="flex flex-col justify-end text-sm text-soft">
            {f.label}
            <input
              id={f.key}
              inputMode={f.mode}
              placeholder="0"
              value={edits[f.key] ?? (base[f.key] ? String(base[f.key]) : "")}
              onChange={(e) => {
                const clean = e.target.value.replace(f.mode === "decimal" ? /[^\d.]/g : /\D/g, "");
                onEdit(f.key, clean.slice(0, 10));
              }}
              className="mt-1 min-h-12 w-full rounded-lg border border-line bg-night px-3 text-base text-ink placeholder:text-soft/70"
            />
          </label>
        ))}
      </div>
    </details>
  );
}
