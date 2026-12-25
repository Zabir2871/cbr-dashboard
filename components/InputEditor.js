"use client";

const FIELDS = [
  { key: "reviewsCount", label: "Text reviews", mode: "numeric", placeholder: "0" },
  { key: "ratingsCount", label: "Star ratings", mode: "numeric" },
  { key: "averageRating", label: "Average rating", mode: "decimal" },
  { key: "authorTotalRatings", label: "Author's total ratings", mode: "numeric" },
];

export default function InputEditor({ book, edits, onEdit, onReset }) {
  const edited = Object.keys(edits).length > 0;
  return (
    <section aria-label="Adjust the inputs" className="glass rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="max-w-2xl">
          <h3 className="font-semibold">Adjust the inputs</h3>
          <p className="mt-1 text-sm leading-relaxed text-soft">
            Open Library and Google Books don&apos;t publish how many text reviews a book has. Until you add that number,
            engagement counts as 0. Take all four figures from the same site for a fair score.
          </p>
        </div>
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
              placeholder={f.placeholder}
              value={edits[f.key] ?? (f.key === "reviewsCount" ? "" : String(book[f.key]))}
              onChange={(e) => {
                const clean = e.target.value.replace(f.mode === "decimal" ? /[^\d.]/g : /\D/g, "");
                onEdit(f.key, clean.slice(0, 10));
              }}
              className="mt-1 min-h-12 w-full rounded-lg border border-line bg-night px-3 text-base text-ink placeholder:text-soft/70"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
